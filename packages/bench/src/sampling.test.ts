/**
 * Tests for the stopping rule: calls that settle stop at the first check, calls that keep
 * drifting run to the ceiling, and slow calls still get `minSamples` timed calls.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import { describe, expect, test } from "vitest";

import { SAMPLING, sample, settled } from "./sampling.js";

/**
 * A fake clock and a call that advances it by the next duration `durations` yields, so the
 * sampler's windows are read from the durations alone.
 */
function source(durations: (call: number) => number) {
	let clock = 0;
	let calls = 0;
	return {
		now: () => clock,
		call: () => {
			let took = durations(calls++);
			clock += took;
			return took;
		},
		calls: () => calls,
	};
}

describe("settled", () => {
	test("accepts a median that moved within the tolerance", () => {
		expect(settled([1, 1, 1, 1, 1.005, 1.005, 1.005, 1.005], 0.01)).toBe(true);
	});

	test("rejects a median that moved past the tolerance", () => {
		expect(settled([1, 1, 1, 1, 1.2, 1.2, 1.2, 1.2], 0.01)).toBe(false);
	});
});

describe("sample", () => {
	test("stops at the first check once a steady call has run the settle window", async () => {
		let steady = source((call) => 2 + (call % 3) * 0.001);
		let samples = await sample(steady.call, SAMPLING, steady.now);
		expect(samples.length).toBe(SAMPLING.settleMs / 2);
		expect(samples.reduce((total, took) => total + took, 0)).toBeLessThan(SAMPLING.settleMs * 1.1);
	});

	test("runs to the ceiling when every call is slower than the last", async () => {
		let drifting = source((call) => 1 + call * 0.01);
		let samples = await sample(drifting.call, SAMPLING, drifting.now);
		let total = samples.reduce((sum, took) => sum + took, 0);
		expect(total).toBeGreaterThanOrEqual(SAMPLING.timeMs);
		expect(total).toBeLessThan(SAMPLING.timeMs + samples.at(-1)!);
	});

	test("times minSamples calls of a call slower than the ceiling allows", async () => {
		let slow = source(() => 600);
		let samples = await sample(slow.call, SAMPLING, slow.now);
		expect(samples.length).toBe(SAMPLING.minSamples);
	});

	test("warms up with at least 3 calls before timing any", async () => {
		let slow = source(() => 600);
		await sample(slow.call, SAMPLING, slow.now);
		expect(slow.calls()).toBe(3 + SAMPLING.minSamples);
	});

	test("keeps at most maxSamples calls", async () => {
		let instant = source(() => 0);
		let options = { ...SAMPLING, warmupMs: 0, settleMs: Infinity, timeMs: Infinity };
		let samples = await sample(instant.call, options, instant.now);
		expect(samples.length).toBe(SAMPLING.maxSamples);
	});
});
