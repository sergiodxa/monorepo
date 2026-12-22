/**
 * Tests for a large city's travel times measured over many hours: they equal measuring the same
 * roads whole, readers keep the last finished measurement until the next is done, and a save
 * and load halfway through measures exactly what an unbroken run does.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { afterEach, beforeEach, describe, expect, test } from "vitest";

import { HOUR } from "../calendar";
import { Simulation } from "../engine";
import { layoutGridCity } from "../opening";
import { rollingTravel, TRAVEL_WORK, travelSkims } from "../zones";

/** The limits outside these tests, restored after each. */
const LIMITS = { ...TRAVEL_WORK };

describe("travel", () => {
	beforeEach(() => {
		TRAVEL_WORK.whole = 1;
		TRAVEL_WORK.hourly = 1;
	});

	afterEach(() => {
		Object.assign(TRAVEL_WORK, LIMITS);
	});

	test("measured a district an hour, the times equal measuring the same roads whole", () => {
		let sim = Simulation.create({ seed: "travel" }, { trackChanges: false });
		layoutGridCity(sim, { columns: 8, rows: 3 });
		expect(rollingTravel(sim.world)).toBe(true);
		let before = sim.snapshot();
		before.travel = undefined;
		Object.assign(TRAVEL_WORK, LIMITS);
		let whole = travelSkims(Simulation.restore(before, { trackChanges: false }).world);
		Object.assign(TRAVEL_WORK, { whole: 1, hourly: 1 });

		sim.advanceTo(sim.time + HOUR);
		let first = sim.world.data.travel?.next;
		let districts = first?.sources.length ?? 0;
		expect(districts).toBeGreaterThan(1);
		sim.advanceTo(sim.time + districts * HOUR);
		expect(sim.world.data.travel?.measured).toBe(first);
		let rolled = travelSkims(sim.world);
		expect(rolled.minutes).toEqual(whole.minutes);
		expect(rolled.km).toEqual(whole.km);
		expect(
			rolled.minutes.flat().filter((value) => value > 0 && Number.isFinite(value)).length,
		).toBeGreaterThan(0);
	});

	test("a save and load halfway through a measurement goes on to the same times", () => {
		let sim = Simulation.create({ seed: "travel" }, { trackChanges: false });
		layoutGridCity(sim, { columns: 8, rows: 3 });
		sim.advanceTo(sim.time + 3 * HOUR);
		let halfway = sim.snapshot();
		expect(halfway.travel?.cursor).toBeGreaterThan(0);

		let restored = Simulation.restore(structuredClone(halfway), { trackChanges: false });
		let horizon = sim.time + 40 * HOUR;
		sim.advanceTo(horizon);
		restored.advanceTo(horizon);
		expect(restored.snapshot()).toEqual(sim.snapshot());
		expect(travelSkims(restored.world).minutes).toEqual(travelSkims(sim.world).minutes);
	});

	test("a measurement finishes within one and a half rounds however often roads change", () => {
		let sim = Simulation.create({ seed: "travel" }, { trackChanges: false });
		layoutGridCity(sim, { columns: 8, rows: 3 });
		sim.advanceTo(sim.time + HOUR);
		let first = sim.world.data.travel?.measured;
		let districts = sim.world.data.travel?.next?.sources.length ?? 0;
		let row = Math.floor(sim.world.data.config.height / 2) + 20;
		for (let hour = 0; hour < 1.5 * districts + 1; hour++) {
			sim.execute({
				type: "build-road",
				actor: sim.player,
				from: { x: 4 + hour, y: row },
				to: { x: 4 + hour, y: row + 1 },
				lines: [],
			});
			sim.advanceTo(sim.time + HOUR);
		}
		expect(sim.world.data.travel?.measured).not.toBe(first);
	});
});
