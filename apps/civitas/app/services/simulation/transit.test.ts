/**
 * Tests for the arithmetic of running a transit line: round-trip time, fleet and frequency,
 * waiting, crowding, fares and the vehicle-hours wages and energy are paid on.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import {
	crowdedMinutes,
	cycleMinutes,
	fareFor,
	lineCapacity,
	sustainableFrequency,
	TRANSIT_VEHICLES,
	vehicleHoursPerDay,
	vehiclesNeeded,
	waitMinutes,
} from "./transit";

describe("cycle and fleet", () => {
	test("a round trip runs every leg twice and dwells at every stop each way", () => {
		expect(cycleMinutes([4, 6], 0.5)).toBe(2 * (10 + 3 * 0.5));
	});

	test("a 30-minute round trip at 6 buses an hour needs 3 buses", () => {
		expect(vehiclesNeeded(30, 6)).toBe(3);
		expect(vehiclesNeeded(31, 6)).toBe(4);
		expect(vehiclesNeeded(30, 0)).toBe(0);
	});

	test("a short fleet runs a lower frequency, never above the one asked for", () => {
		expect(sustainableFrequency(2, 30, 6)).toBe(4);
		expect(sustainableFrequency(10, 30, 6)).toBe(6);
	});

	test("congestion that lengthens the cycle raises the fleet a frequency needs", () => {
		expect(vehiclesNeeded(cycleMinutes([12, 12]), 6)).toBeGreaterThan(
			vehiclesNeeded(cycleMinutes([6, 6]), 6),
		);
	});
});

describe("riders", () => {
	test("riders wait half a headway", () => {
		expect(waitMinutes(6)).toBe(5);
		expect(waitMinutes(0)).toBe(Infinity);
	});

	test("capacity is frequency times vehicle capacity", () => {
		let bus = TRANSIT_VEHICLES["bus-diesel"];
		if (bus === undefined) throw new Error("bus-diesel missing");
		expect(lineCapacity(10, bus)).toBe(700);
	});

	test("a ride feels longer only once the leg is over capacity", () => {
		expect(crowdedMinutes(10, 500, 700)).toBe(10);
		expect(crowdedMinutes(10, 1_400, 700)).toBe(20);
	});
});

describe("fareFor", () => {
	test("a flat fare is the same for any distance", () => {
		expect(fareFor({ kind: "flat", amount: 1.5 }, 1)).toBe(150);
		expect(fareFor({ kind: "flat", amount: 1.5 }, 30)).toBe(150);
	});

	test("a distance fare adds a rate per kilometre", () => {
		expect(fareFor({ kind: "distance", base: 1, perKm: 0.1 }, 12)).toBe(220);
	});
});

describe("vehicleHoursPerDay", () => {
	test("counts the peak fleet for peak hours and a thinner fleet off peak", () => {
		expect(vehicleHoursPerDay(30, 6, 4, 12, 0.5)).toBe(3 * 4 + 2 * 12);
	});
});
