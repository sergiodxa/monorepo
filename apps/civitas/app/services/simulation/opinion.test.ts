/**
 * Public approval: residents judge outcomes against adapting expectations, so approval falls
 * when clinics stop treating everyone and recovers as people get used to it, and each outcome
 * counts against the government holding its power over the city.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import { buildStarterUtilities, createSmallWorld, layoutStarterCity } from "~/app/test/simulation";

import type { Simulation } from "./engine";

import { MONTH } from "./calendar";
import {
	commuteComplaint,
	commuteSatisfaction,
	expectedCommute,
	satisfaction,
	streetsOutcome,
	updateOpinion,
} from "./opinion";
import { DEFAULT_SETTINGS, PRESETS } from "./settings";

const CITY = "g-ar-caba";

/** A city of adults whose clinics treat `served` of a demand of 100 and meet every other need. */
function closeMonth(sim: Simulation, served: number) {
	let { stats } = sim.world.data;
	let residents = sim.world.data.population[sim.world.municipality];
	if (residents !== undefined) residents.cohorts = [0, 0, 100, 300, 200, 100, 50];
	stats.healthcare.demand = 100;
	stats.healthcare.treated = served;
	updateOpinion(sim.world);
}

describe("satisfaction", () => {
	test("is one half when the outcome meets the expectation and rises with the outcome", () => {
		expect(satisfaction("clinics", 0.9, 0.9)).toBe(0.5);
		expect(satisfaction("clinics", 0.95, 0.9)).toBeGreaterThan(0.5);
		expect(satisfaction("clinics", 0.8, 0.9)).toBeLessThan(0.5);
		expect(satisfaction("income", 1_100, 1_000)).toBeCloseTo(satisfaction("income", 110, 100));
	});
});

describe("approval", () => {
	test("falls when clinics treat half their patients, and recovers as expectations adapt", () => {
		let sim = createSmallWorld({}, { trackChanges: false });
		for (let month = 0; month < 3; month++) closeMonth(sim, 100);
		let before = sim.world.data.opinion.governments[CITY]?.approval ?? 0;
		expect(before).toBeCloseTo(0.5);

		closeMonth(sim, 50);
		let after = sim.world.data.opinion.governments[CITY];
		expect(after?.approval).toBeLessThan(before - 0.05);
		expect(after?.components.clinics).toMatchObject({ outcome: 0.5, expectation: 1 });

		for (let month = 0; month < 120; month++) closeMonth(sim, 50);
		expect(sim.world.data.opinion.governments[CITY]?.approval).toBeCloseTo(0.5, 2);
	});

	test("clinics count against whoever holds healthcare over the city", () => {
		let sim = createSmallWorld({}, { trackChanges: false });
		let city = sim.world.data.governments[CITY];
		let nation = sim.world.data.governments["g-ar"];
		if (city === undefined || nation === undefined) throw new TypeError("missing government");
		city.powers = city.powers.filter((power) => power !== "healthcare");
		nation.powers = [...nation.powers, "healthcare"];

		closeMonth(sim, 100);

		expect(sim.world.data.opinion.governments["g-ar"]?.components.clinics).toBeDefined();
		expect(sim.world.data.opinion.governments[CITY]?.components.clinics).toBeUndefined();
	});

	test("a city without adults records no approval", () => {
		let sim = createSmallWorld({}, { trackChanges: false });
		updateOpinion(sim.world);
		expect(sim.world.data.opinion.governments).toEqual({});
	});

	test("reaches the page as one change per judged government", () => {
		let sim = createSmallWorld();
		sim.takeChanges();
		closeMonth(sim, 100);
		expect(sim.takeChanges()).toContainEqual(
			expect.objectContaining({ type: "opinion", government: CITY }),
		);
	});
});

describe("streets", () => {
	/**
	 * A city of `residents` whose first road segment carries `busy` cars at the peak and the rest
	 * one each, with the busy one at `condition` thousandths, every segment owned by the city.
	 */
	function streets(residents: number, condition: number, busy = 100): Simulation {
		let sim = createSmallWorld({}, { trackChanges: false });
		layoutStarterCity(sim);
		sim.world.data.stats.population = residents;
		let segments = Object.values(sim.world.data.roads.segments);
		for (let [index, segment] of segments.entries()) {
			segment.flow = index === 0 ? busy : 1;
			segment.owner = CITY;
			segment.condition = {
				value: index === 0 ? condition : 1_000,
				at: sim.world.data.time,
				rate: 0,
			};
		}
		return sim;
	}

	test("good streets count as fully good, and potholes on the busiest street bring the share down", () => {
		expect(streetsOutcome(streets(50_000, 1_000).world)).toBe(1);
		let worn = streetsOutcome(streets(50_000, 200).world) ?? 1;
		expect(worn).toBeLessThan(0.9);
		let quiet = streetsOutcome(streets(50_000, 200, 1).world) ?? 0;
		expect(Object.keys(streets(0, 0).world.data.roads.segments).length).toBeGreaterThan(1);
		expect(quiet).toBeGreaterThan(worn);
	});

	test("a closed street counts as fully lost while closed", () => {
		let sim = streets(50_000, 1_000);
		let [segment] = Object.values(sim.world.data.roads.segments);
		if (segment === undefined) throw new TypeError("no segment");
		segment.outage = { since: 0, until: sim.world.data.time + MONTH } as typeof segment.outage;
		expect(streetsOutcome(sim.world)).toBeLessThan(0.5);
	});

	/** The city government's approval after `months` month-closes. */
	function approvalAfter(sim: Simulation, months: number): number {
		for (let month = 0; month < months; month++) closeMonth(sim, 100);
		return sim.world.data.opinion.governments[CITY]?.approval ?? 0;
	}

	/** The approval a city of `residents` loses after a year with its busiest street at `condition`. */
	function yearLost(residents: number, condition: number, busy = 100): number {
		let kept = approvalAfter(streets(residents, 1_000, busy), 12);
		return kept - approvalAfter(streets(residents, condition, busy), 12);
	}

	test("a year of broken streets costs about 7 points in a town, 14 at 20,000 and 18 in a large city", () => {
		expect(Math.abs(yearLost(500, 0, 10_000) - 0.07)).toBeLessThan(0.01);
		expect(Math.abs(yearLost(2_000, 0, 10_000) - 0.07)).toBeLessThan(0.01);
		expect(Math.abs(yearLost(20_000, 0, 10_000) - 0.14)).toBeLessThan(0.01);
		expect(Math.abs(yearLost(100_000, 0, 10_000) - 0.18)).toBeLessThan(0.01);
		expect(Math.abs(yearLost(1_000_000, 0, 10_000) - 0.18)).toBeLessThan(0.01);
	});

	test("each step from light potholes to broken streets costs more", () => {
		let light = yearLost(100_000, 650, 10_000);
		let middling = yearLost(100_000, 550, 10_000);
		let heavy = yearLost(100_000, 400, 10_000);
		let broken = yearLost(100_000, 0, 10_000);
		expect(light).toBeLessThan(0.08);
		expect(middling).toBeGreaterThan(light + 0.03);
		expect(Math.abs(heavy - 0.16)).toBeLessThan(0.015);
		expect(broken).toBeGreaterThan(heavy + 0.01);
	});

	test("a few bad streets cost next to nothing, and a well-kept city exactly nothing", () => {
		expect(yearLost(100_000, 0, 1)).toBeLessThan(0.01);
		expect(yearLost(100_000, 1_000)).toBe(0);
	});

	test("the loss builds up over months and is won back over a few months after repairs", () => {
		let sim = streets(100_000, 0, 10_000);
		let kept = approvalAfter(streets(100_000, 1_000, 10_000), 1);
		let first = kept - approvalAfter(sim, 1);
		let year = kept - approvalAfter(sim, 11);
		expect(first).toBeGreaterThan(0.01);
		expect(first).toBeLessThan(year / 2);
		for (let segment of Object.values(sim.world.data.roads.segments)) {
			segment.condition = { value: 1_000, at: sim.world.data.time, rate: 0 };
		}
		let month = kept - approvalAfter(sim, 1);
		expect(month).toBeGreaterThan(year / 2);
		expect(kept - approvalAfter(sim, 8)).toBeLessThan(year / 5);
	});

	test("a decade of broken streets still costs as much as the first year", () => {
		let sim = streets(100_000, 0, 10_000);
		let kept = approvalAfter(streets(100_000, 1_000, 10_000), 120);
		expect(Math.abs(kept - approvalAfter(sim, 120) - 0.18)).toBeLessThan(0.01);
	});

	test("a game that ignores the streets judges none", () => {
		let sim = streets(50_000, 100);
		sim.world.data.config.settings = {
			...sim.world.data.config.settings,
			streetsOpinion: "ignored",
		};
		closeMonth(sim, 100);
		expect(sim.world.data.opinion.governments[CITY]?.components.streets).toBeUndefined();
	});

	test("potholes on streets the nation owns count against the nation, whose budget repaves them", () => {
		let sim = streets(100_000, 100);
		let [segment] = Object.values(sim.world.data.roads.segments);
		if (segment === undefined) throw new TypeError("no segment");
		segment.owner = "g-ar";

		closeMonth(sim, 100);

		let nation = sim.world.data.opinion.governments["g-ar"]?.components.streets;
		let city = sim.world.data.opinion.governments[CITY]?.components.streets;
		expect(nation?.outcome).toBeLessThan(0.9);
		expect(city?.outcome).toBe(1);
		expect(sim.world.data.opinion.streets).toMatchObject({ "g-ar": expect.any(Number), [CITY]: 1 });
	});
});

describe("commute", () => {
	test("residents expect 8 minutes in a town, 10 at 100,000 and 25 at ten million", () => {
		expect(expectedCommute(2_000)).toBe(8);
		expect(expectedCommute(100_000)).toBeCloseTo(10);
		expect(expectedCommute(1_000_000)).toBeCloseTo(17.5);
		expect(expectedCommute(10_000_000)).toBeCloseTo(25);
		expect(expectedCommute(40_000_000)).toBe(25);
	});

	test("a commute within what residents expect pleases them by one half, and one running over less", () => {
		expect(commuteSatisfaction(6, 10)).toBe(0.5);
		expect(commuteSatisfaction(10, 10)).toBe(0.5);
		expect(commuteSatisfaction(14, 10)).toBeLessThan(0.4);
		expect(commuteSatisfaction(25, 10)).toBeLessThan(commuteSatisfaction(14, 10));
	});

	test("a disappointing commute is blamed on distance when empty roads alone run over, otherwise on jams", () => {
		expect(commuteComplaint(5, 0.5, 10)).toBeNull();
		expect(commuteComplaint(12, 0.3, 10)).toBe("distance");
		expect(commuteComplaint(7, 0.3, 10)).toBe("jams");
	});

	test("no game judges commutes until residents without a car can ride the buses", () => {
		expect(DEFAULT_SETTINGS.commuteOpinion).toBe("ignored");
		for (let preset of Object.values(PRESETS)) expect(preset.commuteOpinion).toBe("ignored");

		let sim = createSmallWorld({}, { trackChanges: false });
		buildStarterUtilities(sim, layoutStarterCity(sim));
		sim.advanceTo(2 * MONTH);

		expect(sim.world.data.opinion.governments[CITY]?.components.commute).toBeUndefined();
		expect(sim.diagnostics().commute).toBeNull();
	});

	test("judged, a short commute meets expectations, and a remembered long one is unhappy and explained", () => {
		let settings = { ...DEFAULT_SETTINGS, commuteOpinion: "judged" as const };
		let sim = createSmallWorld({ settings }, { trackChanges: false });
		buildStarterUtilities(sim, layoutStarterCity(sim));
		sim.advanceTo(3 * MONTH);
		let content = sim.world.data.opinion.governments[CITY]?.components.commute;
		let report = sim.diagnostics().commute;
		let districts = report?.districts ?? [];

		for (let district of districts) {
			sim.world.data.opinion.commute![district.district] = { felt: 60, free: 40 };
		}
		updateOpinion(sim.world);
		let unhappy = sim.world.data.opinion.governments[CITY]?.components.commute;
		let explained = sim.diagnostics().commute?.districts ?? [];

		expect(districts.length).toBeGreaterThan(0);
		expect(content?.satisfaction).toBe(0.5);
		expect(content?.expectation).toBe(8);
		expect(unhappy?.satisfaction).toBeLessThan(0.1);
		expect(explained.every((district) => district.complaint === "distance")).toBe(true);
	});
});
