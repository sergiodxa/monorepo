/**
 * Tests for the engine's clock and its guarantees as a deterministic machine: ticks advance by
 * the configured minutes, systems run on their intervals in one fixed order, the same seed and
 * commands always give the same world, and a save restored mid-run carries on identically.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { afterEach, describe, expect, test, vi } from "vitest";

import { buildStarterUtilities, createSmallWorld, layoutStarterCity } from "~/app/test/simulation";

import type { WorldState } from "./types";

import { DAY, HOUR, MONTH, WEEK, YEAR } from "./calendar";
import { SYSTEMS, Simulation } from "./engine";
import { TRAVEL_WORK } from "./zones";

/** A small world with the starter city and its plants, the same for every call with `seed`. */
function starterCity(seed = "civitas-tests"): Simulation {
	let sim = createSmallWorld({ seed }, { trackChanges: false });
	buildStarterUtilities(sim, layoutStarterCity(sim));
	return sim;
}

afterEach(() => {
	vi.restoreAllMocks();
});

describe("time", () => {
	test("each step advances the clock by minutesPerTick", () => {
		let sim = createSmallWorld({ minutesPerTick: 15 });

		sim.step();
		expect(sim.time).toBe(15);
		sim.advance(3);
		expect(sim.time).toBe(HOUR);
		sim.advanceTo(DAY);
		expect(sim.time).toBe(DAY);
		sim.advanceTo(HOUR);
		expect(sim.time).toBe(DAY);
	});

	test("hourly, daily, weekly and monthly systems run on their intervals in a fixed order", () => {
		let calls: Array<{ name: string; time: number }> = [];
		let sim = createSmallWorld(
			{ minutesPerTick: 30 },
			{
				around(system, phase, run) {
					if (phase !== "request") calls.push({ name: system.name, time: sim.time });
					run();
				},
			},
		);

		let lcm = 210 * DAY;
		sim.advanceTo(lcm);

		let count = (name: string) => calls.filter((call) => call.name === name).length;
		expect(count("utilities")).toBe(lcm / HOUR);
		expect(count("travel")).toBe(lcm / HOUR);
		expect(count("census")).toBe(lcm / DAY);
		expect(count("development")).toBe(lcm / DAY);
		expect(count("education")).toBe((3 * lcm) / DAY);
		expect(count("higher-education")).toBe((3 * lcm) / DAY);
		expect(count("healthcare")).toBe((3 * lcm) / DAY);
		expect(count("migration")).toBe(lcm / WEEK);
		expect(count("climate")).toBe(lcm / MONTH);
		expect(count("hazards")).toBe(lcm / DAY);
		expect(count("demographics")).toBe(lcm / MONTH);
		expect(count("public-finance")).toBe(lcm / MONTH);
		expect(count("economy")).toBe(lcm / MONTH);
		expect(count("extraction")).toBe(lcm / DAY);
		expect(count("environment")).toBe(lcm / HOUR);
		expect(count("neighbourhoods")).toBe(lcm / MONTH);
		expect(count("governance")).toBe(lcm / MONTH);
		expect(count("leasing")).toBe(lcm / MONTH);
		expect(count("reliability")).toBe(lcm / MONTH);
		expect(count("renewal")).toBe(lcm / MONTH);
		expect(count("history")).toBe(lcm / MONTH);
		for (let call of calls) {
			let interval = SYSTEMS.find((system) => system.name === call.name)?.interval ?? 1;
			expect(call.time % interval).toBe(0);
		}
		expect(calls.filter((call) => call.time === lcm).map((call) => call.name)).toEqual([
			"hydrology",
			"travel",
			"migration",
			"demographics",
			"education",
			"higher-education",
			"healthcare",
			"climate",
			"fuel",
			"utilities",
			"census",
			"transit",
			"traffic",
			"education",
			"higher-education",
			"healthcare",
			"hazards",
			"transit",
			"education",
			"higher-education",
			"healthcare",
			"waste",
			"region",
			"public-finance",
			"economy",
			"extraction",
			"environment",
			"neighbourhoods",
			"leasing",
			"reliability",
			"renewal",
			"development",
			"opinion",
			"legislature",
			"governance",
			"fuel",
			"sanitation",
			"litter",
			"history",
		]);
	});
});

describe("determinism", () => {
	test("the same seed and commands give identical snapshots", () => {
		let first = starterCity();
		let second = starterCity();

		first.advanceTo(2 * YEAR);
		second.advanceTo(2 * YEAR);

		expect(JSON.stringify(second.snapshot())).toBe(JSON.stringify(first.snapshot()));
	});

	test("different seeds give different worlds", () => {
		let first = starterCity("civitas-tests");
		let second = starterCity("civitas-tests-2");

		first.advanceTo(YEAR);
		second.advanceTo(YEAR);

		expect(JSON.stringify(second.snapshot())).not.toBe(JSON.stringify(first.snapshot()));
	});

	test("tracking changes leaves the simulated world unchanged", () => {
		let headless = starterCity();
		let tracked = createSmallWorld({}, { trackChanges: true });
		buildStarterUtilities(tracked, layoutStarterCity(tracked));

		headless.advanceTo(6 * MONTH);
		tracked.advanceTo(6 * MONTH);

		expect(tracked.takeChanges().length).toBeGreaterThan(0);
		expect(headless.takeChanges()).toEqual([]);
		expect(JSON.stringify(tracked.snapshot())).toBe(JSON.stringify(headless.snapshot()));
	});
});

describe("save and restore", () => {
	test("a world saved mid-run carries on exactly as the original", () => {
		let original = starterCity();
		original.advanceTo(3 * MONTH + 5 * DAY + 7 * HOUR);
		let saved = JSON.parse(JSON.stringify(original.snapshot())) as WorldState;
		let restored = Simulation.restore(saved, { trackChanges: false });

		expect(JSON.stringify(restored.snapshot())).toBe(JSON.stringify(original.snapshot()));
		original.advanceTo(2 * YEAR);
		restored.advanceTo(2 * YEAR);

		expect(JSON.stringify(restored.snapshot())).toBe(JSON.stringify(original.snapshot()));
	});

	test("a restore warmed late, or never, plays exactly as one warmed at once", () => {
		let whole = TRAVEL_WORK.whole;
		TRAVEL_WORK.whole = 0;
		try {
			let original = starterCity();
			original.advanceTo(2 * MONTH + 3 * DAY);
			let saved = JSON.stringify(original.snapshot());
			let restore = (warm: boolean) =>
				Simulation.restore(JSON.parse(saved) as WorldState, { trackChanges: false, warm });
			let warmed = restore(true);
			let late = restore(false);
			let cold = restore(false);

			expect(JSON.stringify(late.snapshot())).toBe(saved);
			late.warm();
			for (let sim of [warmed, late, cold]) sim.advanceTo(4 * MONTH);

			expect(JSON.stringify(late.snapshot())).toBe(JSON.stringify(warmed.snapshot()));
			expect(JSON.stringify(cold.snapshot())).toBe(JSON.stringify(warmed.snapshot()));
		} finally {
			TRAVEL_WORK.whole = whole;
		}
	});

	test("a snapshot is a copy that later ticks leave untouched", () => {
		let sim = starterCity();
		let snapshot = sim.snapshot();
		let text = JSON.stringify(snapshot);

		sim.advanceTo(MONTH);

		expect(JSON.stringify(snapshot)).toBe(text);
		expect(sim.snapshot().time).toBe(MONTH);
	});
});
