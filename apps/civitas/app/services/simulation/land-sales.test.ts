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

import { TERRAIN } from "./catalog";
import { Simulation } from "./engine";
import { parcelsOnOffer } from "./land-sales";
import { insideLimits, RURAL_LAND_PRICE } from "./limits";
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
