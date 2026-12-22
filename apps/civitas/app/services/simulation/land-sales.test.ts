/**
 * Buying land from the province: parcels of at most 41 ha touching the city's limits, sold at
 * once for a price paid to the province, after which the city builds on them; open maps sell
 * nothing, and the half-price rule halves every parcel.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isFailure, isSuccess } from "@sdxc/result";
import { describe, expect, test } from "vitest";

import type { Command } from "./commands";
import type { Rect } from "./geometry";
import type { GameSettings } from "./settings";

import {
	agreementsOf,
	LAND_TERM_PREMIUM,
	landPlan,
	landPlansOf,
	proposeAgreement,
} from "./agreements";
import { MONTH } from "./calendar";
import { capitalAccountOf } from "./capital-fund";
import { TERRAIN } from "./catalog";
import { MARKET_BASE_RATE, quoteLoan } from "./debt";
import { Simulation } from "./engine";
import { parcelsOnOffer } from "./land-sales";
import {
	inNeighbourCore,
	insideLimits,
	NEIGHBOUR_BAND_KM,
	NEIGHBOUR_CORE_KM,
	RURAL_LAND_PRICE,
	territoryAt,
} from "./limits";
import { toCentavos } from "./money";
import { PRESETS } from "./settings";

const CITY = "g-ar-caba";
const PROVINCE = "g-ar-ba";

/** A new game of 512 tiles square under `settings`, with the city's treasury topped up. */
function game(settings: GameSettings = PRESETS.realistic): Simulation {
	let sim = Simulation.create({ seed: "limits", width: 512, height: 512, settings });
	let account = sim.world.data.governments[CITY]?.account ?? "";
	let held = sim.world.data.accounts[account];
	if (held !== undefined) held.balance = toCentavos(100_000_000);
	return sim;
}

/** The parcels the city may buy now. */
function offers(sim: Simulation) {
	let city = sim.world.data.governments[CITY];
	if (city === undefined) throw new Error("No city government");
	return parcelsOnOffer(sim.world, city);
}

/** A tile index as a point on the game's map. */
function pointOf(sim: Simulation, index: number) {
	let { width } = sim.world.data.config;
	return { x: index % width, y: Math.floor(index / width) };
}

/** A purchase of `parcel` by the city. */
function buy(parcel: string): Command {
	return { type: "buy-land", actor: CITY, parcel };
}

describe("parcels on offer", () => {
	test("the province offers dry land of at most 41 ha touching the limits", () => {
		let sim = game();
		let parcels = offers(sim);
		expect(parcels.length).toBeGreaterThan(0);
		for (let parcel of parcels) {
			expect(parcel.area).toBeLessThanOrEqual(410_000);
			expect(parcel.seller).toBe(PROVINCE);
			expect(parcel.sellerKind).toBe("province");
			let tiles = parcel.tiles.map((index) => pointOf(sim, index));
			for (let tile of tiles) {
				expect(insideLimits(sim.world, tile)).toBe(false);
				expect(sim.world.layers.terrain.get(tile)).not.toBe(TERRAIN.water);
			}
			let touches = tiles.some((tile) =>
				[
					{ x: tile.x + 1, y: tile.y },
					{ x: tile.x - 1, y: tile.y },
					{ x: tile.x, y: tile.y + 1 },
					{ x: tile.x, y: tile.y - 1 },
				].some((next) => insideLimits(sim.world, next)),
			);
			expect(touches).toBe(true);
		}
	});

	test("a town too small to raise land prices pays the farmland price", () => {
		let parcel = offers(game())[0];
		expect(parcel?.price).toBe(toCentavos((parcel?.area ?? 0) * RURAL_LAND_PRICE));
	});

	test("the half-price rule halves every parcel", () => {
		let full = offers(game());
		let half = offers(game(PRESETS.relaxed));
		expect(half.map((parcel) => parcel.id)).toEqual(full.map((parcel) => parcel.id));
		half.forEach((parcel, index) => {
			expect(Math.abs(parcel.price - (full[index]?.price ?? 0) / 2)).toBeLessThanOrEqual(1);
		});
	});

	test("an open map sells nothing, since the whole map is the city's", () => {
		expect(offers(game(PRESETS.sandbox))).toEqual([]);
		let refused = game(PRESETS.sandbox).execute(buy("parcel-0-0"));
		expect(isFailure(refused) && refused.error.code).toBe("not-on-offer");
	});
});

describe("buying a parcel", () => {
	test("the city pays the province and builds on the land at once", () => {
		let sim = game();
		let parcel = offers(sim)[0];
		if (parcel === undefined) throw new Error("No parcel on offer");
		let cityAccount = sim.world.data.governments[CITY]?.account ?? "";
		let provinceAccount = sim.world.data.governments[PROVINCE]?.account ?? "";
		let before = {
			city: sim.world.balance(cityAccount),
			province: sim.world.balance(provinceAccount),
		};

		let bought = sim.execute(buy(parcel.id));

		expect(isSuccess(bought)).toBe(true);
		expect(sim.world.balance(cityAccount)).toBe(before.city - parcel.price);
		expect(sim.world.balance(provinceAccount)).toBe(before.province + parcel.price);
		let tiles = parcel.tiles.map((index) => pointOf(sim, index));
		expect(tiles.every((tile) => insideLimits(sim.world, tile))).toBe(true);
		expect(offers(sim).some((offer) => offer.id === parcel.id)).toBe(false);
		let corner = tiles[0] ?? { x: 0, y: 0 };
		let zoned = sim.execute({
			type: "zone",
			actor: CITY,
			zone: "residential",
			area: { x: corner.x, y: corner.y, width: 1, height: 1 },
		});
		expect(isFailure(zoned) && zoned.error.code).not.toBe("outside-limits");
	});

	test("a city keeping its land premiums pays for land from its capital fund first", () => {
		let sim = game();
		let parcel = offers(sim)[0];
		if (parcel === undefined) throw new Error("No parcel on offer");
		let cityAccount = sim.world.data.governments[CITY]?.account ?? "";
		let fund = capitalAccountOf(cityAccount);
		sim.world.transfer(sim.world.data.city.external, fund, parcel.price, "lease-premium");
		let before = sim.world.balance(cityAccount);

		expect(isSuccess(sim.execute(buy(parcel.id)))).toBe(true);
		expect(sim.world.balance(fund)).toBe(0);
		expect(sim.world.balance(cityAccount)).toBe(before);
	});

	test("a purchase survives saving and loading the game", () => {
		let sim = game();
		let parcel = offers(sim)[0];
		sim.execute(buy(parcel?.id ?? ""));
		let loaded = Simulation.restore(sim.world.toJSON());
		let tile = pointOf(loaded, parcel?.tiles[0] ?? 0);
		expect(insideLimits(loaded.world, tile)).toBe(true);
	});

	test("a parcel the city cannot afford is refused", () => {
		let sim = game();
		let account = sim.world.data.governments[CITY]?.account ?? "";
		let held = sim.world.data.accounts[account];
		if (held !== undefined) held.balance = 0;
		let refused = sim.execute(buy(offers(sim)[0]?.id ?? ""));
		expect(isFailure(refused) && refused.error.code).toBe("insufficient-funds");
	});

	test("a parcel that does not touch the limits is not on offer", () => {
		let refused = game().execute(buy("parcel-0-0"));
		expect(isFailure(refused) && refused.error.code).toBe("not-on-offer");
	});

	test("buying parcel after parcel makes room for the largest plant beside the city", () => {
		let sim = game();
		let limits = sim.world.data.limits;
		expect(limits).toBeDefined();
		let xs: number[] = [];
		let ys: number[] = [];
		for (let y = 0; y < 512; y++) {
			for (let x = 0; x < 512; x++) {
				if (insideLimits(sim.world, { x, y })) {
					xs.push(x);
					ys.push(y);
				}
			}
		}
		let site: Rect = { x: Math.min(...xs) - 78, y: Math.min(...ys), width: 78, height: 78 };
		let inside = () => {
			for (let y = site.y; y < site.y + site.height; y++) {
				for (let x = site.x; x < site.x + site.width; x++) {
					let land = sim.world.layers.terrain.get({ x, y }) !== TERRAIN.water;
					if (land && !insideLimits(sim.world, { x, y })) return false;
				}
			}
			return true;
		};
		let purchases = 0;
		while (!inside() && purchases < 8) {
			let next = offers(sim).find((parcel) => {
				let { bounds } = parcel;
				return (
					bounds.x < site.x + site.width &&
					bounds.x + bounds.width > site.x &&
					bounds.y < site.y + site.height &&
					bounds.y + bounds.height > site.y
				);
			});
			if (next === undefined) break;
			expect(isSuccess(sim.execute(buy(next.id)))).toBe(true);
			purchases++;
		}
		expect(inside()).toBe(true);
		expect(purchases).toBeLessThanOrEqual(4);
	});
});

/** A realistic game on the full map, a month in so neighbours have paid taxes, funds topped up. */
function fullMap(): Simulation {
	let sim = Simulation.create({
		seed: "limits",
		width: 1420,
		height: 1420,
		settings: PRESETS.realistic,
	});
	sim.advanceTo(MONTH + 1);
	let account = sim.world.data.governments[CITY]?.account ?? "";
	let held = sim.world.data.accounts[account];
	if (held !== undefined) held.balance = toCentavos(10_000_000_000);
	return sim;
}

/** Hands the city every dry tile on the row west of its centre out to `reach` tiles away. */
function reachWest(sim: Simulation, reach: number) {
	let centre = sim.world.data.limits?.centre ?? { x: 0, y: 0 };
	let row = Array.from({ length: reach }, (_, step) => ({ x: centre.x - step, y: centre.y }));
	sim.world.setTiles("territory", row, 0);
	return centre;
}

describe("neighbouring cities", () => {
	test("a realistic game gives its neighbours the land beyond a ring the province keeps", () => {
		let sim = Simulation.create({
			seed: "limits",
			width: 1420,
			height: 1420,
			settings: PRESETS.realistic,
		});
		let centre = sim.world.data.limits?.centre;
		if (centre === undefined) throw new Error("No neighbours laid");
		let band = NEIGHBOUR_BAND_KM * 100;
		expect(territoryAt(sim.world, { x: centre.x - band + 5, y: centre.y })).toBe("t-ar-ba");
		expect(territoryAt(sim.world, { x: centre.x - band - 5, y: centre.y })).toBe("t-ar-ba-oeste");
		expect(territoryAt(sim.world, { x: centre.x - 50, y: centre.y - band - 50 })).toMatch(
			/t-ar-ba-(norte|oeste)/,
		);
		let relaxed = Simulation.create({
			seed: "limits",
			width: 1420,
			height: 1420,
			settings: PRESETS.relaxed,
		});
		expect(relaxed.world.data.limits?.centre).toBeUndefined();
		expect(territoryAt(relaxed.world, { x: 0, y: 0 })).toBe("t-ar-ba");
	}, 60_000);

	test("a neighbour cedes bare outskirts at the land's price, and has that much less to build on", () => {
		let sim = fullMap();
		reachWest(sim, NEIGHBOUR_BAND_KM * 100);
		let offer = offers(sim).find((parcel) => parcel.territory === "t-ar-ba-oeste");
		if (offer === undefined) throw new Error("No neighbour parcel on offer");
		expect(offer.sellerKind).toBe("municipality");
		expect(offer.price).toBeLessThanOrEqual(toCentavos((offer.area / 10_000) * 20_000));
		let before = sim.world.data.aggregates["t-ar-ba-oeste"]?.developableLand ?? 0;

		expect(isSuccess(sim.execute(buy(offer.id)))).toBe(true);
		let cession = agreementsOf(sim.world.data, CITY)[0];
		expect(cession).toMatchObject({ kind: "cession", status: "ended", endReason: "completed" });
		expect(cession?.response?.reason).toBe("meets-asking");
		expect(insideLimits(sim.world, pointOf(sim, offer.tiles[0] ?? 0))).toBe(true);
		let account = sim.world.data.governments[CITY]?.account ?? "";
		expect(sim.world.data.ledger.current[account]?.["land-cession"]).toBe(-offer.price);
		expect(sim.world.data.aggregates["t-ar-ba-oeste"]?.developableLand).toBeCloseTo(
			before - offer.area / 10_000,
		);
	});

	test("a neighbour's built-up core is never on offer, and a cession of it is refused", () => {
		let sim = fullMap();
		let centre = reachWest(sim, NEIGHBOUR_CORE_KM * 100 - 1);
		let core = { x: centre.x - NEIGHBOUR_CORE_KM * 100 - 2, y: centre.y };
		expect(inNeighbourCore(sim.world, core)).toBe(true);
		let reaching = offers(sim).filter((parcel) =>
			parcel.tiles.some((index) => inNeighbourCore(sim.world, pointOf(sim, index))),
		);
		expect(reaching).toEqual([]);
		let { width } = sim.world.data.config;
		let refused = proposeAgreement(sim.world, CITY, PROVINCE, "cession", {
			from: PROVINCE,
			to: CITY,
			territory: "t-ar-ba-oeste",
			tiles: [core.y * width + core.x],
			price: toCentavos(1_000_000_000),
			asking: 0,
			months: 1,
		});
		expect(refused.status).toBe("rejected");
		expect(refused.response?.reason).toBe("core-land");
		expect(insideLimits(sim.world, core)).toBe(false);
	});
});

describe("paying in instalments", () => {
	test("the land changes hands at once and the price is paid with interest over the months agreed", () => {
		let sim = game();
		let parcel = offers(sim)[0];
		if (parcel === undefined) throw new Error("No parcel on offer");
		let plan = landPlan(sim.world.data, CITY, parcel.price, 4);
		expect(plan.rate).toBeGreaterThan(0);
		expect(plan.total).toBe(plan.instalment * 4);
		expect(plan.interest).toBe(plan.total - parcel.price);
		expect(plan.interest).toBeGreaterThan(0);

		let bought = sim.execute({ type: "buy-land", actor: CITY, parcel: parcel.id, months: 4 });

		expect(isSuccess(bought) && bought.data.cost).toBe(plan.instalment);
		expect(insideLimits(sim.world, pointOf(sim, parcel.tiles[0] ?? 0))).toBe(true);
		expect(landPlansOf(sim.world.data, CITY)).toMatchObject({
			monthly: plan.instalment,
			remaining: plan.instalment * 3,
		});
		let account = sim.world.data.governments[CITY]?.account ?? "";
		let ledger = sim.world.data.ledger.current[account] ?? {};
		expect(-(ledger.interest ?? 0) - (ledger["land-purchase"] ?? 0)).toBe(plan.instalment);

		sim.advanceTo(3 * MONTH + 1);
		let cession = agreementsOf(sim.world.data, CITY).find((each) => each.kind === "cession");
		expect(cession).toMatchObject({ status: "ended", monthsPaid: 4, shortfall: 0 });
		expect(landPlansOf(sim.world.data, CITY)).toMatchObject({ monthly: 0, remaining: 0 });
	});

	test("a city with no month of revenue yet pays the market's base rate, unlike a loan", () => {
		let sim = game();
		expect(sim.world.data.debt.revenue[CITY] ?? []).toEqual([]);
		let price = toCentavos(1_000_000);
		expect(landPlan(sim.world.data, CITY, price, 12).rate).toBeCloseTo(
			MARKET_BASE_RATE + LAND_TERM_PREMIUM,
		);
		expect(quoteLoan(sim.world.data, CITY, price, 12).rate).toBeGreaterThan(MARKET_BASE_RATE);
	});

	test("cash costs the price, and a longer plan charges a higher rate", () => {
		let sim = game();
		let price = toCentavos(1_000_000);
		expect(landPlan(sim.world.data, CITY, price, 1)).toEqual({
			months: 1,
			rate: 0,
			instalment: price,
			total: price,
			interest: 0,
		});
		let year = landPlan(sim.world.data, CITY, price, 12);
		let decade = landPlan(sim.world.data, CITY, price, 120);
		expect(decade.rate).toBeCloseTo(year.rate + LAND_TERM_PREMIUM * 9);
		expect(decade.interest).toBeGreaterThan(year.interest);
	});

	test("a city with revenue pays more a year the longer its plan, however large the payment", () => {
		let sim = game();
		sim.world.data.debt.revenue[CITY] = [toCentavos(50_000)];
		let price = toCentavos(409_600);
		let rates = [12, 60, 120].map((months) => landPlan(sim.world.data, CITY, price, months).rate);
		expect(rates[0]).toBeGreaterThan(MARKET_BASE_RATE);
		expect(rates[1]).toBeGreaterThan(rates[0] ?? 0);
		expect(rates[2]).toBeGreaterThan(rates[1] ?? 0);
	});
});
