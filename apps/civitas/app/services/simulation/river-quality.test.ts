/**
 * Tests for the river's quality: an outfall dirties the stretches below it, a foul stretch fades
 * into its neighbours through every grade, and the bed keeps the river dirty for years.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isFailure } from "@sdxc/result";
import { describe, expect, test } from "vitest";

import { layoutStarterCity } from "~/app/test/simulation";

import type { Command } from "./commands";
import type { RiverGrade } from "./river-quality";

import { DAY, MONTH } from "./calendar";
import { shoreSiteNear } from "./commands";
import { Simulation } from "./engine";
import { riversideFactors } from "./exposure-care";
import { landValueAt, riverEdgeShare, riverWorth } from "./land-value";
import { buildStarterUtilities } from "./layouts";
import {
	BACKGROUND_BOD,
	NEIGHBOUR_RATIO,
	riverBodAt,
	riverCourse,
	riverDay,
	riverGrade,
	riverProfile,
	riversideCare,
	intakeTreatment,
	riverReaches,
	treatmentFactor,
} from "./river-quality";
import { DEFAULT_SETTINGS } from "./settings";
import { sewerageOf } from "./sewerage";

/** The growth seed's starter town on an open map, three months in, before any outfall. */
function town(): Simulation {
	let settings = { ...DEFAULT_SETTINGS, cityLimits: "open" as const };
	let sim = Simulation.create({ seed: "growth", width: 512, height: 384, settings });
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
