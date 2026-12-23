/**
 * Tests for the river's quality: an outfall dirties the stretches below it, a foul stretch fades
 * into its neighbours through every grade, the bed keeps the river dirty for years, and dredges,
 * wetlands and aeration barges clean it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { iife } from "@sdxc/iife";
import { isFailure } from "@sdxc/result";
import { describe, expect, test } from "vitest";

import { layoutStarterCity } from "~/app/test/simulation";

import type { Command } from "./commands";
import type { RiverGrade } from "./river-quality";
import type { Stats } from "./types";

import { DAY, MONTH } from "./calendar";
import { checkSite, shoreSiteNear } from "./commands";
import { holderOf } from "./control";
import { Simulation } from "./engine";
import { riversideFactors } from "./exposure-care";
import { landValueAt, riverEdgeShare } from "./land-value";
import { buildStarterUtilities } from "./layouts";
import { toCentavos } from "./money";
import { neighbourhoodAt } from "./neighbourhoods";
import { RIVER_APPROVAL, riverApproval } from "./opinion";
import {
	BACKGROUND_BOD,
	cleaningFouled,
	DREDGE_COST_PER_REACH,
	DREDGE_DAYS,
	DREDGE_MAX_REACHES,
	DREDGE_SHARE,
	dredgeOutlook,
	dredgeSpan,
	NEIGHBOUR_RATIO,
	REFOUL_WARNING_YEARS,
	riverBodAt,
	riverCourse,
	riverDay,
	riverGrade,
	riverProfile,
	riversideCare,
	intakeTreatment,
	riverColumnBeside,
	parkRiverFactor,
	riverReaches,
	riverWorth,
	treatmentFactor,
} from "./river-quality";
import { DEFAULT_SETTINGS } from "./settings";
import { sewerageOf } from "./sewerage";

/**
 * The growth seed's starter town on an open map, three months in, before any outfall, with the
 * river coming in clean so only the city's own sewage shows in it.
 */
function town(): Simulation {
	let settings = { ...DEFAULT_SETTINGS, cityLimits: "open" as const };
	let sim = Simulation.create({ seed: "growth", width: 512, height: 384, settings });
	sim.world.data.config.upstreamTowns = false;
	buildStarterUtilities(sim, layoutStarterCity(sim));
	sim.advanceTo(3 * MONTH);
	return sim;
}

/** A spot for `building` on the river's north bank at column `x`, or null when none fits. */
function bank(sim: Simulation, building: string, x: number): { x: number; y: number } | null {
	let top = Math.min(
		...riverCourse(sim.world)
			.tiles.filter((tile) => tile.x === x)
			.map((tile) => tile.y),
	);
	return shoreSiteNear(sim.world, sim.player, building, { x, y: top - 2 });
}

/** Sends `command`, failing the test with its refusal when it is refused. */
function run(sim: Simulation, command: Command) {
	let result = sim.execute(command);
	if (isFailure(result)) throw new Error(`refused: ${JSON.stringify(result.error)}`);
}

describe("river quality", () => {
	test("reads each stretch by its oxygen demand", () => {
		expect(riverGrade(2)).toBe("good");
		expect(riverGrade(5)).toBe("fair");
		expect(riverGrade(10)).toBe("poor");
		expect(riverGrade(20)).toBe("foul");
	});

	test("an outfall on the river dirties the stretches below it and leaves those above clean", () => {
		let sim = town();
		let spot = shoreSiteNear(sim.world, sim.player, "sewageOutfall", { x: 364, y: 302 });
		if (spot === null) throw new Error("no river bank near the town");
		run(sim, {
			type: "place-building",
			actor: sim.player,
			building: "sewageOutfall",
			...spot,
			connect: true,
		});
		run(sim, { type: "sewer-neighbourhood", actor: sim.player });
		for (let building of sim.world.buildings()) {
			if (building.status === "construction") building.status = "operating";
		}
		sim.advanceTo(sim.world.data.time + 60 * DAY);

		let reaches = riverReaches(sim.world);
		let below = reaches.findIndex((reach) => reach.from <= spot.x && spot.x <= reach.to);
		expect(below).toBeGreaterThan(0);
		for (let reach of reaches.slice(0, below - 2)) {
			expect(reach.bod).toBeCloseTo(BACKGROUND_BOD, 6);
		}
		expect(reaches[below]?.bod).toBeGreaterThan(BACKGROUND_BOD + 0.05);
		expect(sim.world.data.riverQuality?.bed[below]).toBeGreaterThan(0);
		expect(sim.world.data.stats.sanitation?.river).toBeGreaterThan(BACKGROUND_BOD);
	});

	test("a town is warned before drawing water below its own outfall, or discharging above it", () => {
		let sim = town();
		let near = (x: number) => bank(sim, "waterPump", x);
		let outfall = bank(sim, "sewageOutfall", 364);
		let below = near(400);
		let above = near(320);
		if (outfall === null || below === null || above === null) throw new Error("no river bank");
		let pump = (at: { x: number; y: number }): Command => ({
			type: "place-building",
			actor: sim.player,
			building: "waterPump",
			...at,
		});
		run(sim, { type: "place-building", actor: sim.player, building: "sewageOutfall", ...outfall });

		let downstream = sim.preview(pump(below));
		if (isFailure(downstream)) throw new Error(JSON.stringify(downstream.error));
		expect(downstream.data.warnings?.map((each) => each.id)).toEqual([
			"command.intake-below-outfall",
		]);
		let upstream = sim.preview(pump(above));
		if (isFailure(upstream)) throw new Error(JSON.stringify(upstream.error));
		expect(upstream.data.warnings).toBeUndefined();

		run(sim, pump(below));
		let second = bank(sim, "sewageOutfall", 340);
		if (second === null) throw new Error("no river bank");
		let discharge = sim.preview({
			type: "place-building",
			actor: sim.player,
			building: "sewageOutfall",
			...second,
		});
		if (isFailure(discharge)) throw new Error(JSON.stringify(discharge.error));
		expect(discharge.data.warnings?.map((each) => each.id)).toEqual([
			"command.outfall-above-intake",
		]);
	});

	test("a foul stretch fades into its neighbours through every grade, and along each column", () => {
		let sim = town();
		riverDay(sim.world);
		let quality = sim.world.data.riverQuality;
		if (quality === undefined) throw new Error("no river quality");
		let middle = Math.floor(quality.bed.length / 2);
		quality.bed[middle] = 20_000_000;
		for (let day = 0; day < 60; day++) riverDay(sim.world);

		let bod = sim.world.data.riverQuality?.bod ?? [];
		let order: RiverGrade[] = ["good", "fair", "poor", "foul"];
		expect(riverGrade(bod[middle] ?? 0)).toBe("foul");
		expect(bod[middle - 1]).toBeGreaterThan(BACKGROUND_BOD + 1);
		for (let at = 1; at < bod.length; at++) {
			let [before, after] = [bod[at - 1] ?? 0, bod[at] ?? 0];
			expect(Math.max(before, after) / Math.min(before, after)).toBeLessThanOrEqual(
				NEIGHBOUR_RATIO + 1e-9,
			);
			let step = order.indexOf(riverGrade(after)) - order.indexOf(riverGrade(before));
			expect(Math.abs(step)).toBeLessThanOrEqual(1);
		}
		let profile = riverProfile(sim.world);
		expect(profile.bod).toHaveLength(bod.length * riverCourse(sim.world).span);
		for (let at = 1; at < profile.bod.length; at++) {
			let [before, after] = [profile.bod[at - 1] ?? 0, profile.bod[at] ?? 0];
			expect(Math.abs(after - before)).toBeLessThanOrEqual(Math.max(before, after) * 0.06);
		}
		expect(riverBodAt(sim.world, profile.start + 3)).toBeCloseTo(profile.bod[3] ?? 0, 9);
	});

	test("what lies on the bed keeps the water above clean for years after the source stops", () => {
		let sim = town();
		riverDay(sim.world);
		let quality = sim.world.data.riverQuality;
		if (quality === undefined) throw new Error("no river quality");
		quality.bed[0] = 2_000_000;
		let after = (days: number) => {
			for (let day = 0; day < days; day++) riverDay(sim.world);
			return sim.world.data.riverQuality?.bod[0] ?? 0;
		};
		let weeks = after(60);
		let years = after(3 * 365);
		expect(riverGrade(weeks)).not.toBe("good");
		expect(years).toBeGreaterThan(BACKGROUND_BOD);
		expect(years).toBeLessThan(weeks);
		expect(years - BACKGROUND_BOD).toBeGreaterThan((weeks - BACKGROUND_BOD) / 3);
	});

	test("a river bank is worth +17% for homes by good water, +8% by middling and -10% by foul", () => {
		let sim = town();
		riverDay(sim.world);
		let bank = riverCourse(sim.world).tiles.find((tile) => tile.x === 300);
		if (bank === undefined) throw new Error("no river at column 300");
		let total = (bod: number) => {
			let quality = sim.world.data.riverQuality;
			if (quality === undefined) throw new Error("no river quality");
			quality.bod = quality.bod.map(() => bod);
			return landValueAt(sim.world, bank, "homes")
				.effects.filter((each) => each.kind === "water-edge" || each.kind === "river")
				.reduce((sum, each) => sum + each.amount, 0);
		};
		expect(total(2)).toBeCloseTo(0.17, 9);
		expect(total(6)).toBeCloseTo(0.08, 9);
		expect(total(30)).toBeCloseTo(-0.1, 9);
		expect(total(9)).toBeLessThan(total(6));
		expect(total(9)).toBeGreaterThan(total(30));
		expect(riverWorth(9)).toBeCloseTo(-0.5, 9);
		expect(riverEdgeShare(7.5)).toBeCloseTo(0.5, 9);
	});

	test("a river intake's running cost rises with the treatment its water needs, smoothly", () => {
		let sim = town();
		riverDay(sim.world);
		let spot = bank(sim, "waterPump", 300);
		if (spot === null) throw new Error("no bank for a pump");
		run(sim, { type: "place-building", actor: sim.player, building: "waterPump", ...spot });
		let pump = sim.world.buildings().find((each) => each.type === "waterPump" && each.x === spot.x);
		if (pump === undefined) throw new Error("no pump");
		let at = (bod: number) => {
			let quality = sim.world.data.riverQuality;
			if (quality === undefined) throw new Error("no river quality");
			quality.bod = quality.bod.map(() => bod);
			return intakeTreatment(sim.world, pump);
		};
		expect(at(2)).toBe(1);
		expect(at(6)).toBeCloseTo(1.15, 9);
		expect(at(12)).toBeCloseTo(1.4, 9);
		expect(at(40)).toBe(2);
		expect(treatmentFactor(9)).toBeCloseTo(1.275, 9);
		expect(treatmentFactor(12.001)).toBeCloseTo(treatmentFactor(11.999), 3);
		let well = sim.world.buildings().find((each) => each.type !== "waterPump");
		if (well !== undefined) expect(intakeTreatment(sim.world, well)).toBe(1);
	});

	test("neighbours of a foul river need up to 3% more care, and up to 20% if they drink from it", () => {
		let sim = town();
		riverDay(sim.world);
		let home = sim.world.buildings().find((building) => building.residents > 0);
		if (home === undefined) throw new Error("no home");
		let top = Math.min(
			...riverCourse(sim.world)
				.tiles.filter((tile) => tile.x === 300)
				.map((tile) => tile.y),
		);
		home.x = 300;
		home.y = top - home.height - 5;
		let drained = sewerageOf(sim.world).buildings[home.id];
		if (drained !== undefined) drained.cause = null;
		let care = (bod: number, water: number) => {
			let quality = sim.world.data.riverQuality;
			if (quality === undefined) throw new Error("no river quality");
			quality.bod = quality.bod.map(() => bod);
			home.service.water = water;
			return riversideCare(sim.world);
		};

		expect(care(2, 0)).toMatchObject({ risk: 0, drinkers: 0 });
		expect(care(6, 0)).toMatchObject({ risk: 0, drinkers: 0 });
		let piped = care(30, 1);
		expect(piped.risk).toBeGreaterThan(0);
		expect(piped.drinkers).toBe(0);
		let drinking = care(30, 0);
		expect(drinking.risk).toBeCloseTo((piped.risk * 0.2) / 0.03, 9);
		expect(drinking.drinkers).toBe(home.residents);
		expect(care(9, 1).risk).toBeCloseTo(piped.risk / 2, 9);

		if (drained !== undefined) {
			drained.cause = "septic-overflow";
			drained.service = 0;
			expect(care(30, 1).risk).toBe(0);
			let share =
				home.residents /
				sim.world.buildings().reduce((sum, building) => sum + building.residents, 0);
			let exposure = piped.risk / (0.03 * share);
			expect(care(30, 0).risk).toBeCloseTo(share * Math.max(0, exposure * 0.2 - 0.1), 9);
		}
		expect(riversideFactors(0.03).primary).toBeCloseTo(1.03, 9);
		expect(riversideFactors(0.5).primary).toBeCloseTo(1.2, 9);
		expect(riversideFactors(0.2).surgery).toBe(1);
	});

	test("a new town by a good river with no piped water yet feels nothing from it", () => {
		let sim = town();
		for (let building of sim.world.buildings()) building.service.water = 0;
		sim.advanceTo(sim.world.data.time + 2 * MONTH);
		expect(riversideCare(sim.world).risk).toBe(0);
		expect(sim.world.data.stats.sanitation?.riverside ?? 0).toBe(0);
		expect(sim.world.data.stats.sanitation?.drinkers ?? 0).toBe(0);
	});

	test("each day's report gives the map the river's gradient and each pump its treatment", () => {
		let sim = town();
		let spot = bank(sim, "waterPump", 300);
		if (spot === null) throw new Error("no bank for a pump");
		run(sim, { type: "place-building", actor: sim.player, building: "waterPump", ...spot });
		let pump = sim.world.buildings().find((each) => each.type === "waterPump" && each.x === spot.x);
		if (pump === undefined) throw new Error("no pump");
		sim.advanceTo(sim.world.data.time + DAY);

		let report = sim.world.diagnostics.riverQuality;
		expect(report?.profile).toEqual(riverProfile(sim.world));
		expect(report?.reaches).toEqual(riverReaches(sim.world));
		expect(report?.reaches[0]?.from).toBe(report?.profile.start);
		expect(report?.intakes[pump.id]).toEqual({
			treatment: intakeTreatment(sim.world, pump),
			grade: "good",
		});
	});

	test("an overflowing cesspit lowers the land around it as much as it spills", () => {
		let sim = town();
		let house = sim.world.buildings().find((building) => building.residents > 0);
		if (house === undefined) throw new Error("no home");
		let beside = { x: house.x, y: house.y };
		let overflow = (share: number, day: number) => {
			sim.world.data.sanitationOverflow = { day, buildings: { [house.id]: share } };
			return (
				landValueAt(sim.world, beside, "homes").effects.find((each) => each.kind === "overflow")
					?.amount ?? 0
			);
		};
		let half = overflow(0.5, 1);
		let all = overflow(1, 2);
		expect(half).toBeLessThan(0);
		expect(all).toBeCloseTo(half * 2, 9);
	});

	test("a game without sanitation keeps no river quality", () => {
		let settings = { ...DEFAULT_SETTINGS, cityLimits: "open" as const, sanitation: "off" as const };
		let sim = Simulation.create({ seed: "growth", width: 512, height: 384, settings });
		sim.advanceTo(2 * MONTH);
		expect(riverCourse(sim.world).reaches).toBeGreaterThan(0);
		expect(sim.world.data.riverQuality).toBeUndefined();
		expect(riverReaches(sim.world)).toEqual([]);
	});
});

describe("cleaning the river", () => {
	/** The town with its first stretch's bed loaded as years of raw sewage leave it. */
	function dirtied(): Simulation {
		let sim = town();
		riverDay(sim.world);
		let quality = sim.world.data.riverQuality;
		if (quality === undefined) throw new Error("no river quality");
		quality.bed[0] = 2_000_000;
		return sim;
	}

	test("a dredge is paid at once and lifts most of a stretch's bed when it is done", () => {
		let sim = dirtied();
		let course = riverCourse(sim.world);
		let account = sim.world.data.governments[sim.player]?.account ?? "";
		let before = sim.world.balance(account);
		let dredge: Command = {
			type: "dredge-river",
			actor: sim.player,
			from: course.start,
			to: course.start + course.span - 1,
		};

		sim.takeChanges();
		run(sim, dredge);
		let ordered = sim.takeChanges().find((change) => change.type === "river-dredging");
		expect(ordered).toEqual({
			type: "river-dredging",
			dredges: [
				{
					from: 0,
					to: 0,
					done: sim.world.data.time + DREDGE_DAYS * DAY,
					columns: { from: course.start, to: course.start + course.span - 1 },
				},
			],
		});
		expect(before - sim.world.balance(account)).toBe(toCentavos(DREDGE_COST_PER_REACH));
		expect(isFailure(sim.preview(dredge))).toBe(true);
		let bed = sim.world.data.riverQuality?.bed[0] ?? 0;
		sim.advanceTo(sim.world.data.time + (DREDGE_DAYS + 1) * DAY);

		expect(sim.world.data.riverQuality?.bed[0]).toBeLessThan(bed * (1 - DREDGE_SHARE) * 1.05);
		expect(sim.world.data.riverDredging).toBeUndefined();
		let finished = sim.takeChanges().filter((change) => change.type === "river-dredging");
		expect(finished).toEqual([{ type: "river-dredging", dredges: [] }]);
	});

	test("a dredge order covers at most a kilometre of river", () => {
		let sim = dirtied();
		let course = riverCourse(sim.world);
		let span = dredgeSpan(sim.world, course.start, course.start + 40 * course.span);
		expect(span).toMatchObject({ from: 0, to: DREDGE_MAX_REACHES - 1 });
		expect(span?.bed).toBe(2_000_000);
	});

	test("a game without sanitation has no river to dredge", () => {
		let sim = Simulation.create({ seed: "growth", width: 512, height: 384 });
		sim.world.data.config.settings = { ...sim.world.data.config.settings, sanitation: "off" };
		let refused = sim.preview({ type: "dredge-river", actor: sim.player, from: 0, to: 50 });
		expect(isFailure(refused) && refused.error.code).toBe("invalid-parameter");
	});

	test("a bank wetland takes a quarter of what the city added off the water passing it", () => {
		let probe = dirtied();
		let course = riverCourse(probe.world);
		let government = probe.world.data.governments[probe.player] ?? null;
		let wetland = probe.world.content.buildings.riverWetland;
		let site = iife(() => {
			for (let x = course.start + course.span; x < course.start + 30 * course.span; x++) {
				let top = Math.min(...course.tiles.filter((tile) => tile.x === x).map((tile) => tile.y));
				for (let y = top - 12; y <= top - 8; y++) {
					let footprint = { x, y, width: 10, height: 10 };
					if (isFailure(checkSite(probe.world, government, footprint, wetland?.site))) continue;
					let column = riverColumnBeside(probe.world, footprint) ?? x;
					return { spot: { x, y }, reach: Math.floor((column - course.start) / course.span) };
				}
			}
			throw new Error("no bank for the wetland");
		});
		let below = site.reach + 2;
		let added = (wetland: boolean) => {
			let sim = dirtied();
			if (wetland) {
				let { spot } = site;
				sim.world.addBuilding({
					id: "wetland",
					type: "riverWetland",
					...spot,
					width: 10,
					height: 10,
					owner: "a-test",
					status: "operating",
					network: null,
					connected: false,
					service: { electricity: 1, water: 1 },
					residents: 0,
					workers: 0,
				});
			}
			for (let day = 0; day < 60; day++) riverDay(sim.world);
			return (sim.world.data.riverQuality?.bod[below] ?? 0) - BACKGROUND_BOD;
		};
		let without = added(false);
		expect(without).toBeGreaterThan(0.1);
		expect(added(true) / without).toBeLessThan(0.9);
		expect(added(true) / without).toBeGreaterThan(0.6);
	});

	test("an aeration barge cleans only while it has power", () => {
		let added = (power: number | null) => {
			let sim = dirtied();
			if (power !== null) {
				let course = riverCourse(sim.world);
				let spot = bank(sim, "riverAerator", course.start + Math.floor(course.span / 2));
				if (spot === null) throw new Error("no bank for the barge");
				sim.world.addBuilding({
					id: "barge",
					type: "riverAerator",
					...spot,
					width: 2,
					height: 2,
					owner: "a-test",
					status: "operating",
					network: null,
					connected: false,
					service: { electricity: power, water: 1 },
					residents: 0,
					workers: 0,
				});
			}
			for (let day = 0; day < 60; day++) riverDay(sim.world);
			return (sim.world.data.riverQuality?.bod[6] ?? 0) - BACKGROUND_BOD;
		};
		expect(added(1)).toBeLessThan(added(null) * 0.75);
		expect(added(0)).toBeCloseTo(added(null), 6);
	});

	test("a dredged stretch beside dirty ones blends into them through every grade", () => {
		let sim = dirtied();
		let quality = sim.world.data.riverQuality;
		if (quality === undefined) throw new Error("no river quality");
		for (let reach = 0; reach < 12; reach++) quality.bed[reach] = 2_000_000;
		let course = riverCourse(sim.world);
		let column = course.start + 5 * course.span;
		run(sim, { type: "dredge-river", actor: sim.player, from: column, to: column });
		sim.advanceTo(sim.world.data.time + (DREDGE_DAYS + 30) * DAY);

		let bod = sim.world.data.riverQuality?.bod ?? [];
		expect(sim.world.data.riverQuality?.bed[5]).toBeLessThan(1_000_000);
		expect(largestStep(bod)).toBeLessThanOrEqual(NEIGHBOUR_RATIO + 1e-9);
	});

	test("an aeration barge's stretches blend into the dirtier water around them", () => {
		let sim = dirtied();
		let course = riverCourse(sim.world);
		let spot = bank(sim, "riverAerator", course.start + Math.floor(course.span / 2));
		if (spot === null) throw new Error("no bank for the barge");
		sim.world.addBuilding({
			id: "barge",
			type: "riverAerator",
			...spot,
			width: 2,
			height: 2,
			owner: "a-test",
			status: "operating",
			network: null,
			connected: false,
			service: { electricity: 1, water: 1 },
			residents: 0,
			workers: 0,
		});
		for (let day = 0; day < 60; day++) riverDay(sim.world);
		expect(largestStep(sim.world.data.riverQuality?.bod ?? [])).toBeLessThanOrEqual(
			NEIGHBOUR_RATIO + 1e-9,
		);
	});

	test("a dredge's outlook gives its price and each stretch now and once settled", () => {
		let sim = dirtied();
		let quality = sim.world.data.riverQuality;
		if (quality === undefined) throw new Error("no river quality");
		for (let reach = 0; reach < 6; reach++) quality.bed[reach] = 2_000_000;
		for (let day = 0; day < 60; day++) riverDay(sim.world);
		let course = riverCourse(sim.world);
		let outlook = dredgeOutlook(sim.world, course.start, course.start + 6 * course.span - 1);
		if (outlook === null) throw new Error("no outlook");

		expect(outlook.cost).toBe(6 * DREDGE_COST_PER_REACH);
		expect(outlook.days).toBe(DREDGE_DAYS);
		expect(outlook.lifted).toBeGreaterThan(0);
		for (let reach of outlook.reaches.slice(0, 6)) {
			expect(reach.after).toBeLessThan(reach.now);
		}
		expect(outlook.refouls).toBeNull();
	});

	test("dredging below a raw outfall warns that the city's own sewage will foul it again", () => {
		let sim = town();
		let spot = shoreSiteNear(sim.world, sim.player, "sewageOutfall", { x: 364, y: 302 });
		if (spot === null) throw new Error("no river bank near the town");
		run(sim, {
			type: "place-building",
			actor: sim.player,
			building: "sewageOutfall",
			...spot,
			connect: true,
		});
		run(sim, { type: "sewer-neighbourhood", actor: sim.player });
		for (let building of sim.world.buildings()) {
			if (building.status === "construction") building.status = "operating";
		}
		sim.advanceTo(sim.world.data.time + 120 * DAY);
		let outfall = sim.world.buildings().find((building) => building.type === "sewageOutfall");

		let outlook = dredgeOutlook(sim.world, spot.x, spot.x + 20);
		expect(outlook?.refouls?.outfall).toBe(outfall?.id);
		expect(outlook?.refouls?.years).toBeLessThan(REFOUL_WARNING_YEARS);
	});

	test("cleaning where a raw outfall keeps the river poor names it; elsewhere nothing", () => {
		let sim = town();
		riverDay(sim.world);
		let course = riverCourse(sim.world);
		let far = course.start + 2 * course.span;
		run(sim, { type: "dredge-river", actor: sim.player, from: far, to: far });
		expect(cleaningFouled(sim.world)).toBeNull();

		let spot = shoreSiteNear(sim.world, sim.player, "sewageOutfall", { x: 364, y: 302 });
		if (spot === null) throw new Error("no river bank near the town");
		run(sim, {
			type: "place-building",
			actor: sim.player,
			building: "sewageOutfall",
			...spot,
			connect: true,
		});
		run(sim, { type: "sewer-neighbourhood", actor: sim.player });
		for (let building of sim.world.buildings()) {
			if (building.status === "construction") building.status = "operating";
		}
		sim.advanceTo(sim.world.data.time + 30 * DAY);
		run(sim, { type: "dredge-river", actor: sim.player, from: spot.x, to: spot.x + 20 });
		let outfall = sim.world.buildings().find((building) => building.type === "sewageOutfall");
		let named = outfall === undefined ? null : neighbourhoodAt(sim.world, outfall);

		let fouled = cleaningFouled(sim.world);
		expect(fouled).toBeNull();
		sim.world.data.river.flow = 400;
		fouled = cleaningFouled(sim.world);
		expect(fouled?.grade === "poor" || fouled?.grade === "foul").toBe(true);
		expect(fouled?.worst).toBe(named?.name ?? "");
	});

	test("residents by a good river feel better about it, and worse by a foul one", () => {
		let sim = town();
		riverDay(sim.world);
		let quality = sim.world.data.riverQuality;
		let home = sim.world.buildings().find((building) => building.residents > 0);
		if (quality === undefined || home === undefined) throw new Error("no river or home");
		let top = Math.min(
			...riverCourse(sim.world)
				.tiles.filter((tile) => tile.x === 300)
				.map((tile) => tile.y),
		);
		home.x = 300;
		home.y = top - home.height - 5;
		let mood = (bod: number) => {
			quality.bod = quality.bod.map(() => bod);
			return riversideCare(sim.world).mood;
		};
		expect(mood(2)).toBeGreaterThan(0);
		expect(mood(6)).toBeCloseTo(0, 9);
		expect(mood(30)).toBeLessThan(0);
		expect(mood(30)).toBeCloseTo(-2 * mood(2), 9);

		let government = holderOf(sim.world.data, sim.world.municipality, "infrastructure");
		sim.world.data.stats.sanitation = {
			...sim.world.data.stats.sanitation,
			riverMood: -0.5,
		} as Stats["sanitation"];
		expect(riverApproval(sim.world, government?.id ?? "")).toBeCloseTo(-RIVER_APPROVAL / 2, 9);
		expect(riverApproval(sim.world, "someone-else")).toBe(0);
	});

	test("a park on the bank of a clean river counts twice, fading to once by the worst of fair", () => {
		let sim = town();
		let quality = sim.world.data.riverQuality;
		let course = riverCourse(sim.world);
		if (quality === undefined) throw new Error("no river quality");
		let x = course.start + 5 * course.span;
		let top = Math.min(...course.tiles.filter((tile) => tile.x === x).map((tile) => tile.y));
		let onBank = { x, y: top - 3, width: 2, height: 2 };
		let inland = { x, y: top - 40, width: 2, height: 2 };
		let factor = (bod: number, park = onBank) => {
			quality.bod = quality.bod.map(() => bod);
			return parkRiverFactor(sim.world, park);
		};
		expect(factor(2)).toBe(2);
		expect(factor(4.5)).toBeCloseTo(1.5, 1);
		expect(factor(8)).toBe(1);
		expect(factor(2, inland)).toBe(1);
	});
});

/** The largest ratio between the water of two neighbouring stretches. */
function largestStep(bod: ReadonlyArray<number>): number {
	let largest = 1;
	for (let at = 1; at < bod.length; at++) {
		let [low, high] = [bod[at - 1] ?? 1, bod[at] ?? 1].sort((a, b) => a - b);
		largest = Math.max(largest, (high ?? 1) / (low ?? 1));
	}
	return largest;
}
