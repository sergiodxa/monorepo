/**
 * Tests for the reliability arithmetic: condition read from its last value and rate, how fast
 * assets wear, the capacity a worn asset keeps, failure hazards and the seeded, independent
 * draws that schedule failures, and what a repair costs.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import { DAY, YEAR } from "./calendar";
import {
	POTHOLE_CONDITION,
	potholesAt,
	availability,
	capacityFactor,
	conditionAt,
	failureDelay,
	failureDraw,
	FAILURE_FREQUENCY,
	FULL_CONDITION,
	hazardPerYear,
	minutesUntil,
	rebase,
	repairCost,
	wearRate,
} from "./reliability";

describe("conditionAt", () => {
	test("is the stored value less the rate times the days since", () => {
		expect(conditionAt({ value: 900, at: 0, rate: 2 }, 10 * DAY)).toBe(880);
	});

	test("never falls below zero", () => {
		expect(conditionAt({ value: 10, at: 0, rate: 2 }, 100 * DAY)).toBe(0);
	});

	test("reads the stored value at its own minute", () => {
		expect(conditionAt({ value: 640, at: 5 * DAY, rate: 3 }, 5 * DAY)).toBe(640);
	});
});

describe("rebase", () => {
	test("writes today's whole value and the new rate, so reads continue without a jump", () => {
		let condition = { value: 1_000, at: 0, rate: 1.5 };
		let rebased = rebase(condition, 3 * DAY, 4);
		expect(rebased).toEqual({ value: 996, at: 3 * DAY, rate: 4 });
		expect(Number.isInteger(rebased.value)).toBe(true);
	});
});

describe("wearRate", () => {
	let durability = { designLifeYears: 30, loadSensitivity: 2, useSensitivity: 0.5 };

	test("an idle, unmaintained asset wears out over its design life", () => {
		let rate = wearRate(durability, { utilisation: 0, coverage: 0, preventiveEffect: 0.6 });
		expect(rate * 30 * 360).toBeCloseTo(FULL_CONDITION, 9);
	});

	test("use and overload speed wear", () => {
		let idle = wearRate(durability, { utilisation: 0, coverage: 1, preventiveEffect: 0.6 });
		let busy = wearRate(durability, { utilisation: 1, coverage: 1, preventiveEffect: 0.6 });
		let overloaded = wearRate(durability, { utilisation: 1.5, coverage: 1, preventiveEffect: 0.6 });
		expect(busy).toBeCloseTo(idle * 1.5, 12);
		expect(overloaded).toBeCloseTo(idle * (1 + 2 * 0.5 + 0.5 * 1.5), 12);
	});

	test("preventive maintenance slows wear in proportion to what was paid", () => {
		let none = wearRate(durability, { utilisation: 1, coverage: 0, preventiveEffect: 0.6 });
		let half = wearRate(durability, { utilisation: 1, coverage: 0.5, preventiveEffect: 0.6 });
		let full = wearRate(durability, { utilisation: 1, coverage: 1, preventiveEffect: 0.6 });
		expect(half).toBeCloseTo(none * 0.7, 12);
		expect(full).toBeCloseTo(none * 0.4, 12);
	});
});

describe("capacityFactor", () => {
	let curve = { wornThreshold: 600, minCapacity: 0.5 };

	test("a sound asset delivers its full capacity", () => {
		expect(capacityFactor(1_000, curve)).toBe(1);
		expect(capacityFactor(600, curve)).toBe(1);
	});

	test("below the threshold capacity falls linearly to the minimum at zero", () => {
		expect(capacityFactor(300, curve)).toBeCloseTo(0.75, 12);
		expect(capacityFactor(0, curve)).toBe(0.5);
	});
});

describe("hazardPerYear", () => {
	let failures = { baseFailureRate: 0.05, conditionSensitivity: 3 };

	test("a new asset fails at the base rate", () => {
		expect(hazardPerYear(FULL_CONDITION, failures, FAILURE_FREQUENCY.normal)).toBeCloseTo(0.05, 12);
	});

	test("the hazard rises exponentially as condition falls", () => {
		expect(hazardPerYear(0, failures, FAILURE_FREQUENCY.normal)).toBeCloseTo(
			0.05 * Math.exp(3),
			12,
		);
		expect(hazardPerYear(500, failures, 1)).toBeGreaterThan(hazardPerYear(800, failures, 1));
	});

	test("the per-game failure setting scales it, and off means never", () => {
		expect(hazardPerYear(FULL_CONDITION, failures, FAILURE_FREQUENCY.frequent)).toBeCloseTo(
			0.15,
			12,
		);
		expect(hazardPerYear(0, failures, FAILURE_FREQUENCY.off)).toBe(0);
	});
});

describe("failureDelay", () => {
	test("is the exponential waiting time for a uniform draw, in minutes", () => {
		expect(failureDelay(1, 1 - Math.exp(-1))).toBeCloseTo(YEAR, 6);
	});

	test("a zero hazard never fails", () => {
		expect(failureDelay(0, 0.5)).toBe(Infinity);
	});

	test("a higher hazard fails sooner for the same draw", () => {
		expect(failureDelay(2, 0.3)).toBeCloseTo(failureDelay(1, 0.3) / 2, 6);
	});
});

describe("failureDraw", () => {
	test("is reproducible for the same seed, asset and counter", () => {
		expect(failureDraw("civitas", "b-12", 3)).toBe(failureDraw("civitas", "b-12", 3));
	});

	test("stays in [0, 1) and differs across assets and counters", () => {
		let draws = [
			failureDraw("civitas", "b-12", 0),
			failureDraw("civitas", "b-12", 1),
			failureDraw("civitas", "b-13", 0),
			failureDraw("other", "b-12", 0),
		];
		for (let draw of draws) {
			expect(draw).toBeGreaterThanOrEqual(0);
			expect(draw).toBeLessThan(1);
		}
		expect(new Set(draws).size).toBe(draws.length);
	});

	test("one asset's draw never depends on another's", () => {
		let alone = failureDraw("civitas", "b-12", 0);
		for (let counter = 0; counter < 50; counter++) failureDraw("civitas", "b-99", counter);
		expect(failureDraw("civitas", "b-12", 0)).toBe(alone);
	});
});

describe("minutesUntil", () => {
	test("is when a wearing condition reaches a level", () => {
		expect(minutesUntil({ value: 900, at: DAY, rate: 2 }, 800)).toBe(DAY + 50 * DAY);
	});

	test("a level already reached is now, and a condition that never falls never reaches it", () => {
		expect(minutesUntil({ value: 500, at: DAY, rate: 2 }, 800)).toBe(DAY);
		expect(minutesUntil({ value: 900, at: 0, rate: 0 }, 800)).toBe(Infinity);
	});
});

describe("repairCost", () => {
	test("is the share of replacement cost for the condition restored", () => {
		expect(repairCost(300, 800, 100_000, 0.6)).toBeCloseTo(100_000 * 0.6 * 0.5, 9);
	});

	test("restoring nothing costs nothing", () => {
		expect(repairCost(900, 800, 100_000, 0.6)).toBe(0);
	});
});

describe("availability", () => {
	test("a plant out of service delivers nothing until its repair completes", () => {
		expect(availability({ outage: { until: 10 } }, 5)).toBe(0);
		expect(availability({ outage: { until: 10 } }, 10)).toBe(1);
	});

	test("a worn plant delivers what its condition allows, and a new one all of it", () => {
		expect(availability({}, 0)).toBe(1);
		expect(availability({ condition: { value: 0, at: 0, rate: 0 } }, 0)).toBe(0.5);
	});
});

describe("potholesAt", () => {
	test("pavement above the pothole condition is smooth and costs nothing", () => {
		expect(potholesAt(POTHOLE_CONDITION)).toEqual({
			state: "smooth",
			speedLoss: 0,
			capacityLoss: 0,
			costPerKm: 0,
		});
	});

	test("speed, capacity and car damage worsen as the pavement wears, and it breaks up", () => {
		let potholed = potholesAt(500);
		let broken = potholesAt(100);
		expect(potholed.state).toBe("potholed");
		expect(broken.state).toBe("broken");
		expect(potholed.speedLoss).toBeGreaterThan(0);
		expect(broken.speedLoss).toBeGreaterThan(potholed.speedLoss);
		expect(broken.capacityLoss).toBeGreaterThan(potholed.capacityLoss);
		expect(broken.costPerKm).toBeGreaterThan(potholed.costPerKm);
		expect(potholesAt(0).speedLoss).toBeCloseTo(0.5);
	});
});
