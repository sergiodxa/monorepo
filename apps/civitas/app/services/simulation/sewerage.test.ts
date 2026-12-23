/**
 * Specifies how a city gets its sewers: cesspits until an outfall, sewers with every street
 * after one, the offer to sewer a neighbourhood's streets, what the day's sewerage reports, and
 * which new buildings wait for a sewer.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isFailure, isSuccess } from "@sdxc/result";
import { describe, expect, test } from "vitest";

import { layoutStarterCity } from "~/app/test/simulation";

import type { Command } from "./commands";
import type { GameSettings } from "./settings";

import { DAY, HOUR, MONTH, YEAR } from "./calendar";
import { sewerOffers, shoreSiteNear } from "./commands";
import { Simulation } from "./engine";
import { rectTiles } from "./geometry";
import { siteLandPrice } from "./land-sales";
import { landValueAt } from "./land-value";
import { buildStarterUtilities } from "./layouts";
import { territoryIndex } from "./limits";
import { toCentavos } from "./money";
import { DEFAULT_SETTINGS } from "./settings";
import {
	needsSewer,
	noteOverflow,
	sanitationStats,
	sewerageOf,
	sewerJoins,
	unseweredStreets,
} from "./sewerage";
import { SOIL } from "./soil";

/** The shore lot below the bluff, which no street reaches. */
const SHORE = { x: 427, y: 194 };

/** A town on the bluff three months in, once its first neighbourhood has a name. */
function bluffTown(settings: Partial<GameSettings> = {}): Simulation {
	let all = { ...DEFAULT_SETTINGS, cityLimits: "open" as const, ...settings };
	let sim = Simulation.create({ seed: "growth", width: 512, height: 384, settings: all });
	buildStarterUtilities(sim, layoutStarterCity(sim));
	sim.advanceTo(3 * MONTH);
	return sim;
}

/** Places `building` at `at`, joined to the city's lines when it offers to be. */
function place(sim: Simulation, building: string, at: { x: number; y: number }): Command {
	return { type: "place-building", actor: sim.player, building, ...at, connect: true };
}

/** Sends `command`, failing the test with its refusal when it is refused. */
function run(sim: Simulation, command: Command) {
	let result = sim.execute(command);
	if (isFailure(result)) throw new Error(`refused: ${JSON.stringify(result.error)}`);
	return result.data;
}

/** Finishes every building under way at once. */
function finishAll(sim: Simulation) {
	for (let building of sim.world.buildings()) {
		if (building.status === "construction") building.status = "operating";
	}
}

/** A neighbourhood with streets and no sewer, the largest by street length. */
function largestUnsewered(sim: Simulation): string {
	let [best] = [...unseweredStreets(sim.world)]
		.filter(([id]) => id !== "")
		.sort((a, b) => b[1].length - a[1].length);
	if (best === undefined) throw new Error("no unsewered neighbourhood");
	return best[0];
}

/** A short street off the town's edge, laid by the player, and the tiles it covers. */
function newStreet(sim: Simulation) {
	let { transport, terrain } = sim.world.layers;
	for (let y = 0; y < transport.height; y++) {
		for (let x = 0; x < transport.width - 8; x++) {
			if (transport.get({ x, y }) === 0) continue;
			let to = { x: x + 6, y };
			let clear = true;
			for (let step = 1; step <= 6; step++) {
				let tile = { x: x + step, y };
				if (transport.get(tile) !== 0 || terrain.get(tile) !== 0) clear = false;
				if (sim.world.buildingAt(tile) !== undefined) clear = false;
			}
			if (!clear) continue;
			let command: Command = { type: "build-road", actor: sim.player, from: { x, y }, to };
			if (isSuccess(sim.preview(command))) {
				run(sim, command);
				return Array.from({ length: 6 }, (_, index) => ({ x: x + index + 1, y }));
			}
		}
	}
	throw new Error("no room for a street");
}

describe("sewerage", () => {
	test("a town before its outfall drains every building to a cesspit and lays no sewers", () => {
		let sim = bluffTown();
		let street = newStreet(sim);
		let sewers = sim.world.utilityLayer("sewer");

		expect(street.filter((tile) => sewers.get(tile) !== 0)).toEqual([]);
		let sewerage = sewerageOf(sim.world);
		expect(sewerage.networks).toEqual([]);
		expect(sewerage.onSite.buildings).toBeGreaterThan(0);
		expect(Object.values(sewerage.buildings).every((building) => !building.sewered)).toBe(true);
	});

	test("an outfall on the shore is offered the sewer to it, and streets lay sewers after", () => {
		let sim = bluffTown();
		let preview = sim.preview(place(sim, "sewageOutfall", SHORE));
		if (isFailure(preview)) throw new Error(JSON.stringify(preview.error));
		expect(preview.data.connection?.networks).toEqual(["sewer"]);
		expect(preview.data.connection?.length).toBeGreaterThan(0);
		expect(sewerOffers(sim.world, sim.player).outfall).toBe(false);

		run(sim, place(sim, "sewageOutfall", SHORE));
		expect(sewerOffers(sim.world, sim.player).outfall).toBe(true);
		let street = newStreet(sim);
		let sewers = sim.world.utilityLayer("sewer");

		expect(street.every((tile) => sewers.get(tile) !== 0)).toBe(true);
		expect(sim.world.utilityNetwork("sewer").accessOf({ ...SHORE, width: 2, height: 2 })).not.toBe(
			null,
		);
	});

	test("sewering a neighbourhood lays its streets and the run joining them to the outfall", () => {
		let sim = bluffTown();
		run(sim, place(sim, "sewageOutfall", SHORE));
		let neighbourhood = largestUnsewered(sim);
		let streets = unseweredStreets(sim.world);
		let tiles = streets.get(neighbourhood) ?? [];
		let join = sewerJoins(sim.world, streets).get(neighbourhood) ?? [];
		expect(join.length).toBeGreaterThan(0);
		let offer = sewerOffers(sim.world, sim.player).neighbourhoods[neighbourhood];
		let command: Command = { type: "sewer-neighbourhood", actor: sim.player, neighbourhood };

		let preview = sim.preview(command);
		if (isFailure(preview)) throw new Error(JSON.stringify(preview.error));
		expect(offer).toEqual({
			length: (tiles.length + join.length) * 10,
			cost: preview.data.cost,
			joined: true,
			waiting: 0,
		});
		run(sim, command);

		let sewers = sim.world.utilityLayer("sewer");
		expect([...tiles, ...join].every((tile) => sewers.get(tile) !== 0)).toBe(true);
		finishAll(sim);
		let drained = sewerageOf(sim.world).networks.filter((network) => network.buildings > 0);
		expect(drained.length).toBeGreaterThan(0);
		expect(drained.every((network) => network.outfalls.length > 0)).toBe(true);
		expect(unseweredStreets(sim.world).has(neighbourhood)).toBe(false);
		let again = sim.preview(command);
		expect(isFailure(again) && again.error.code).toBe("nothing-to-sewer");
	});

	test("sewage reaching an outfall with no works goes out untreated, and lagoons treat their share", () => {
		let sim = bluffTown();
		run(sim, place(sim, "sewageOutfall", SHORE));
		let city = sewerOffers(sim.world, sim.player).city;
		let preview = sim.preview({ type: "sewer-neighbourhood", actor: sim.player });
		expect(isSuccess(preview) && preview.data.cost).toBe(city.cost);
		run(sim, { type: "sewer-neighbourhood", actor: sim.player });
		expect(unseweredStreets(sim.world).size).toBe(0);
		finishAll(sim);
		sim.advance(24);

		let [raw] = sewerageOf(sim.world).networks;
		expect(raw?.outfalls.length).toBe(1);
		expect(raw?.collected).toBeGreaterThan(0);
		expect(raw?.treated).toBe(0);
		expect(raw?.untreated).toBeCloseTo(raw?.collected ?? 0, 6);
		let sewered = Object.values(sewerageOf(sim.world).buildings).filter((each) => each.sewered);
		expect(sewered.length).toBeGreaterThan(0);
		expect(sewered.every((each) => each.service === 0 && each.cause === "treatment-full")).toBe(
			true,
		);

		let treasury = sim.world.data.accounts[sim.world.data.governments[sim.player]?.account ?? ""];
		if (treasury !== undefined) treasury.balance = toCentavos(10_000_000);
		let spot = lagoonSpot(sim);
		if (spot === null) throw new Error("no lot for lagoons");
		run(sim, place(sim, "sewageLagoons", spot));
		finishAll(sim);
		sim.advance(24);

		let [treated] = sewerageOf(sim.world).networks;
		expect(treated?.works.length).toBe(1);
		expect(treated?.treated).toBeCloseTo(Math.min(1_250, treated?.collected ?? 0), 6);
		expect((treated?.treated ?? 0) + (treated?.untreated ?? 0)).toBeCloseTo(
			treated?.collected ?? 0,
			6,
		);
	});

	test("without an outfall, or in a game without sanitation, a neighbourhood is refused its sewers", () => {
		let sim = bluffTown();
		let neighbourhood = largestUnsewered(sim);
		let refused = sim.preview({ type: "sewer-neighbourhood", actor: sim.player, neighbourhood });
		expect(isFailure(refused) && refused.error.code).toBe("no-outfall");
		let before = sewerOffers(sim.world, sim.player).neighbourhoods[neighbourhood];
		let streets = unseweredStreets(sim.world).get(neighbourhood) ?? [];
		expect(before).toMatchObject({ length: streets.length * 10, joined: false });

		let off = bluffTown({ sanitation: "off" });
		run(off, place(off, "sewageOutfall", SHORE));
		let street = newStreet(off);
		let sewers = off.world.utilityLayer("sewer");
		expect(street.filter((tile) => sewers.get(tile) !== 0)).toEqual([]);
		let offRefused = off.preview({
			type: "sewer-neighbourhood",
			actor: off.player,
			neighbourhood: largestUnsewered(off),
		});
		expect(isFailure(offRefused) && offRefused.error.code).toBe("sanitation-off");
		expect(sewerageOf(off.world).buildings).toEqual({});
		expect(sewerOffers(off.world, off.player)).toEqual({
			neighbourhoods: {},
			city: { length: 0, cost: 0, joined: true, waiting: 0 },
			outfall: false,
		});
	});
});

describe("lift stations", () => {
	test("sewage below its outfall backs up until a lift station pumps it up", () => {
		let sim = bluffTown();
		run(sim, place(sim, "sewageOutfall", SHORE));
		run(sim, {
			type: "sewer-neighbourhood",
			actor: sim.player,
			neighbourhood: largestUnsewered(sim),
		});
		finishAll(sim);
		let outfall = sim.world.buildings().find((building) => building.type === "sewageOutfall");
		if (outfall === undefined) throw new Error("no outfall");
		let { elevation } = sim.world.layers;
		for (let tile of rectTiles(outfall)) elevation.set(tile, 255);

		let below = sewerageOf(sim.world);
		let network = below.networks.find((each) => each.outfalls.includes(outfall.id));
		expect(network?.unlifted).toBeGreaterThan(0);
		expect(network?.overflow).toBeGreaterThanOrEqual(network?.unlifted ?? 0);
		let backedUp = Object.values(below.buildings).filter((each) => each.cause === "below-outfall");
		expect(backedUp.length).toBeGreaterThan(0);
		expect(backedUp.every((each) => each.sewered && each.service === 0)).toBe(true);
		noteOverflow(sim.world);
		let spilling = Object.keys(sim.world.data.sanitationOverflow?.buildings ?? {});
		expect(spilling.length).toBeGreaterThanOrEqual(backedUp.length);

		let stats = sanitationStats(sim.world);
		expect(stats.belowOutfall?.homes).toBeGreaterThan(0);
		expect(stats.overflowing).toBe(0);
		let lifts = sewerOffers(sim.world, sim.player).lifts ?? {};
		let [offer] = Object.values(lifts);
		expect(offer?.homes).toBe(stats.belowOutfall?.homes);
		let lifted = offer?.site ?? null;
		if (lifted === null) throw new Error("no site offered for a lift station");
		let preview = sim.preview(place(sim, "liftStation", lifted));
		expect(isSuccess(preview) && preview.data.cost).toBe(offer?.cost);
		run(sim, place(sim, "liftStation", lifted));
		finishAll(sim);
		sim.advanceTo(sim.world.data.time + DAY);
		let station = sim.world.buildings().find((building) => building.type === "liftStation");
		expect(station?.service.electricity).toBe(1);
		let after = sewerageOf(sim.world).networks.find((each) => each.outfalls.includes(outfall.id));
		expect(after?.unlifted ?? 0).toBeLessThan(network?.unlifted ?? 0);
		expect(after?.unlifted).toBe(0);
		expect(after?.overflow).toBe(0);
		expect(sanitationStats(sim.world).belowOutfall).toBeUndefined();
		expect(sewerOffers(sim.world, sim.player).lifts).toBeUndefined();
		for (let tile of rectTiles(outfall)) elevation.set(tile, 0);
		sim.advanceTo(sim.world.data.time + DAY);
		expect(sewerageOf(sim.world).networks.every((each) => each.unlifted === 0)).toBe(true);
	});

	test("an outfall above homes warns before it is placed, and their sewer offer counts them", () => {
		let sim = bluffTown();
		let warned = (code: string) => {
			let preview = sim.preview(place(sim, "sewageOutfall", SHORE));
			if (isFailure(preview)) throw new Error(JSON.stringify(preview.error));
			return (preview.data.warnings ?? []).some((each) => each.id === code);
		};
		expect(warned("command.outfall-above-homes")).toBe(false);
		let { elevation } = sim.world.layers;
		let site = { ...SHORE, width: 2, height: 2 };
		for (let tile of rectTiles(site)) elevation.set(tile, 255);
		expect(warned("command.outfall-above-homes")).toBe(true);

		run(sim, place(sim, "sewageOutfall", SHORE));
		let offers = sewerOffers(sim.world, sim.player);
		let below = Object.values(offers.neighbourhoods).map((offer) => offer.below ?? 0);
		expect(below.some((homes) => homes > 0)).toBe(true);
		expect(offers.city.below).toBe(below.reduce((sum, homes) => sum + homes, 0));
	});
});

describe("sewage works and their land", () => {
	test("pay for the land they stand on in a new game, and lagoons smell to the homes round them", () => {
		let sim = bluffTown();
		run(sim, place(sim, "sewageOutfall", SHORE));
		let offers = sewerOffers(sim.world, sim.player).works ?? [];
		let lagoons = offers.filter((option) => option.building === "sewageLagoons");
		let plants = offers.filter((option) => option.building === "treatmentPlant");
		expect(lagoons.length).toBeGreaterThan(1);
		expect(plants.length).toBe(lagoons.length);
		for (let option of offers) {
			expect(option.land).toBeGreaterThan(0);
			expect(option.cost).toBe(option.construction + option.land + option.main);
			expect(option.tenYears).toBe(option.cost + option.monthly * 120);
		}
		let near = lagoons[0];
		let far = lagoons.at(-1);
		expect(near?.distance).toBeLessThan(far?.distance ?? 0);
		expect(far?.main).toBeGreaterThan(near?.main ?? 0);

		let treasury = sim.world.data.accounts[sim.world.data.governments[sim.player]?.account ?? ""];
		if (treasury !== undefined) treasury.balance = toCentavos(10_000_000);
		let spot = lagoonSpot(sim);
		let preview = spot === null ? null : sim.preview(place(sim, "sewageLagoons", spot));
		let site =
			spot !== null && preview !== null && isSuccess(preview)
				? { at: spot, plan: preview.data }
				: null;
		if (site === null) throw new Error("no site for lagoons");
		let footprint = { ...site.at, width: 12, height: 12 };
		expect(site.plan.land).toBe(toCentavos(siteLandPrice(sim.world, footprint)));
		run(sim, place(sim, "sewageLagoons", site.at));
		finishAll(sim);
		let beside = { x: site.at.x + 14, y: site.at.y + 6 };
		let smell = landValueAt(sim.world, beside, "homes").effects.find(
			(each) => each.kind === "lagoons",
		);
		expect(smell?.amount).toBeLessThan(0);
	});

	test("stay free and odourless in a save from before works paid for land", () => {
		let sim = bluffTown();
		delete sim.world.data.config.worksPayLand;
		run(sim, place(sim, "sewageOutfall", SHORE));
		let lagoons = (sewerOffers(sim.world, sim.player).works ?? []).find(
			(option) => option.building === "sewageLagoons",
		);
		expect(lagoons?.land).toBe(0);
	});
});

describe("cesspits", () => {
	test("soak away over the whole lot, so a home with a yard overflows less", () => {
		let sim = Simulation.create({
			seed: "growth",
			width: 512,
			height: 384,
			settings: { ...DEFAULT_SETTINGS, cityLimits: "open" },
		});
		let { soil } = sim.world.layers;
		for (let y = 0; y < soil.height; y++) {
			for (let x = 0; x < soil.width; x++) soil.set({ x, y }, SOIL.hydromorphic);
		}
		buildStarterUtilities(sim, layoutStarterCity(sim));
		sim.advanceTo(3 * MONTH);
		let drained = sewerageOf(sim.world).buildings;
		let home = sim.world
			.buildings()
			.find((building) => building.residents > 0 && (drained[building.id]?.service ?? 1) < 0.5);
		if (home === undefined) throw new Error("no overflowing home on clay");
		let before = drained[home.id]?.service ?? 0;

		home.yard = [home.x + home.width, home.y, 4, home.height];
		sim.advanceTo(sim.world.data.time + DAY);
		let after = sewerageOf(sim.world).buildings[home.id]?.service ?? 0;
		expect(home.yard).toEqual([home.x + home.width, home.y, 4, home.height]);
		expect(after).toBeGreaterThan(before);
	});
});

describe("an outfall on the province's shore", () => {
	test("is placed paying the province its right of way, which records the province's leave", () => {
		let sim = bluffTown({ cityLimits: DEFAULT_SETTINGS.cityLimits });
		shoreToProvince(sim);
		let spot = SHORE;
		let preview = sim.preview(place(sim, "sewageOutfall", spot));
		if (isFailure(preview)) throw new Error(JSON.stringify(preview.error));
		expect(preview.data.rightOfWay).toBeGreaterThan(0);

		run(sim, place(sim, "sewageOutfall", spot));
		let leaves = Object.values(sim.world.data.agreements).filter(
			(agreement) => agreement.kind === "outfall",
		);
		expect(leaves).toHaveLength(1);
		expect(leaves[0]?.status).toBe("active");
		expect(leaves[0]?.response?.reason).toBe("nowhere-else-to-drain");
		expect(sewerOffers(sim.world, sim.player).outfall).toBe(true);
	});
});

describe("taking up sanitation mid-game", () => {
	test("turns it on with a year in which no lot waits for a sewer, and only once", () => {
		let sim = bluffTown({ sanitation: "off", sewerRequirement: "everywhere" });
		let house = sim.world.content.buildings["house"];
		if (house === undefined) throw new Error("no house type");
		let lot = { x: 10, y: 10, width: house.width, height: house.height };
		let start: Command = { type: "start-sanitation", actor: sim.player };

		sim.takeChanges();
		run(sim, start);
		expect(sim.world.data.config.settings.sanitation).toBe("modelled");
		expect(sim.takeChanges()).toContainEqual({
			type: "settings",
			settings: sim.world.data.config.settings,
		});
		expect(sim.world.data.sanitationGrace).toBe(sim.world.data.time + YEAR);
		expect(needsSewer(sim.world, house, lot)).toBe(false);
		let again = sim.preview(start);
		expect(isFailure(again) && again.error.code).toBe("invalid-parameter");

		sim.world.data.sanitationGrace = sim.world.data.time;
		expect(needsSewer(sim.world, house, lot)).toBe(true);
	});
});

describe("snapping to the shore", () => {
	test("finds the shore lot from a pointer a tile or two off it, and nothing farther", () => {
		let sim = bluffTown();
		let near = (x: number, y: number) =>
			shoreSiteNear(sim.world, sim.player, "sewageOutfall", { x, y });
		expect(near(SHORE.x, SHORE.y)).toEqual(SHORE);
		let inland = near(SHORE.x - 2, SHORE.y);
		let afloat = near(SHORE.x + 1, SHORE.y);
		for (let spot of [inland, afloat]) {
			if (spot === null) throw new Error("no shore within reach");
			expect(isSuccess(sim.preview(place(sim, "sewageOutfall", spot)))).toBe(true);
		}
		expect(near(SHORE.x - 40, SHORE.y)).toBeNull();
	});
});

describe("monthly sanitation", () => {
	test("counts at the first noon of a month who drains where, and the overflow on waterlogged ground", () => {
		let sim = Simulation.create({
			seed: "growth",
			width: 512,
			height: 384,
			settings: { ...DEFAULT_SETTINGS, cityLimits: "open" },
		});
		let { soil } = sim.world.layers;
		for (let y = 0; y < soil.height; y++) {
			for (let x = 0; x < soil.width; x++) soil.set({ x, y }, SOIL.hydromorphic);
		}
		buildStarterUtilities(sim, layoutStarterCity(sim));
		sim.advanceTo(3 * MONTH + 11 * HOUR);
		let before = sim.world.data.stats.sanitation;
		sim.advanceTo(3 * MONTH + 13 * HOUR);
		let stats = sim.world.data.stats.sanitation;
		if (stats === undefined) throw new Error("no sanitation stats");
		expect(stats).not.toEqual(before);
		expect(stats.sewered).toBe(0);
		expect(stats.cesspits).toBe(sim.world.data.stats.population);
		expect(stats.overflowing).toBeGreaterThan(0);
		expect(stats.overflowing).toBeLessThanOrEqual(stats.cesspits);
	});

	test("a game without sanitation keeps no reading", () => {
		let sim = bluffTown({ sanitation: "off" });
		sim.advanceTo(4 * MONTH + 13 * HOUR);
		expect(sim.world.data.stats.sanitation).toBeUndefined();
	});
});

describe("sewer requirement", () => {
	test("under the dense requirement only homes that take their hectare past 150 a hectare wait", () => {
		let sim = bluffTown({ sewerRequirement: "dense" });
		let { world } = sim;
		let empty = { x: 0, y: 0, width: 4, height: 4 };
		let types = world.content.buildings;
		let type = (id: string) => {
			let found = types[id];
			if (found === undefined) throw new Error(`no ${id}`);
			return found;
		};
		expect(needsSewer(world, type("house"), empty)).toBe(false);
		expect(needsSewer(world, type("midrise"), empty)).toBe(false);
		expect(needsSewer(world, type("highrise"), empty)).toBe(true);
		expect(needsSewer(world, type("highrise"), empty, 400)).toBe(false);
		let home = world.buildings().find((building) => building.type === "apartments");
		if (home === undefined) throw new Error("no apartments in the town");
		expect(needsSewer(world, type("midrise"), home)).toBe(true);

		let everywhere = bluffTown({ sewerRequirement: "everywhere" });
		expect(needsSewer(everywhere.world, type("house"), empty)).toBe(true);
		let off = bluffTown({ sewerRequirement: "everywhere", sanitation: "off" });
		expect(needsSewer(off.world, type("house"), empty)).toBe(false);
		let nowhere = bluffTown({ sewerRequirement: "nowhere" });
		expect(needsSewer(nowhere.world, type("highrise"), empty)).toBe(false);
	});

	test("developers wait for sewers where every building needs one, and build once they are laid", () => {
		let settings = { ...DEFAULT_SETTINGS, cityLimits: "open" as const };
		let sim = Simulation.create({
			seed: "growth",
			width: 512,
			height: 384,
			settings: { ...settings, sewerRequirement: "everywhere" },
		});
		buildStarterUtilities(sim, layoutStarterCity(sim));
		let zoned = () =>
			sim.world
				.buildings()
				.filter((building) => sim.world.content.buildings[building.type]?.developer === "zone")
				.length;
		let waiting = 0;
		for (let day = 1; day <= 30; day++) {
			sim.advanceTo(day * DAY);
			let said = sim.diagnostics().messages.find((each) => each.id === "development.sewer-needed");
			if (said !== undefined) waiting = Math.max(waiting, Number(said.params.lots));
		}
		expect(zoned()).toBe(0);
		expect(waiting).toBeGreaterThan(0);
		let offers = sewerOffers(sim.world, sim.player);
		let named = Object.values(offers.neighbourhoods).reduce((sum, each) => sum + each.waiting, 0);
		expect(offers.city.waiting).toBeGreaterThan(0);
		expect(named).toBeLessThanOrEqual(offers.city.waiting);

		run(sim, place(sim, "sewageOutfall", SHORE));
		finishAll(sim);
		run(sim, { type: "sewer-neighbourhood", actor: sim.player });
		sim.advanceTo(60 * DAY);
		expect(zoned()).toBeGreaterThan(0);
	});
});

/** Hands the shore round `SHORE` to the province, so an outfall there stands outside the limits. */
function shoreToProvince(sim: Simulation) {
	let limits = sim.world.data.limits;
	if (limits === undefined) throw new Error("the town has no limits");
	let province = territoryIndex(limits, "t-ar-ba");
	let tiles = [...rectTiles({ x: SHORE.x - 6, y: SHORE.y - 6, width: 14, height: 14 })];
	sim.world.setTiles("territory", tiles, province);
}

/** The first lot near the outfall, in row order, where lagoons may stand joined to its sewer. */
function lagoonSpot(sim: Simulation): { x: number; y: number } | null {
	for (let y = SHORE.y - 60; y < SHORE.y + 60; y += 2) {
		for (let x = SHORE.x - 60; x < SHORE.x + 60; x += 2) {
			let result = sim.preview(place(sim, "sewageLagoons", { x, y }));
			if (isSuccess(result)) return { x, y };
		}
	}
	return null;
}
