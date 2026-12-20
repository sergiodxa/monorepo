/**
 * The property harness run at CI size: seeded runs of random commands and waits, every engine and
 * system invariant checked after every step, and each run replayed from founding and from a
 * mid-run save. `sdxc run invariants` runs the same harness for longer and with more seeds.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import { MONTH } from "./calendar";
import { allInvariants, ENGINE_INVARIANTS, firstDifference, runProperty } from "./invariants";

/** Seeds of the CI runs; each one is a different sequence of commands and waits. */
const SEEDS = ["prop-1", "prop-2", "prop-3", "prop-4"];

/** How long each CI run lasts. */
const RUN_MONTHS = 12;

describe("invariants under random commands", () => {
	for (let seed of SEEDS) {
		test(`seed ${seed} keeps every invariant for a year, replays and restores exactly`, () => {
			let report = runProperty({ seed, months: RUN_MONTHS });

			expect(report.violations).toEqual([]);
			expect(report.commands).toBeGreaterThan(100);
		});
	}
});

describe("the harness", () => {
	test("collects the engine's invariants and every system's", () => {
		let names = allInvariants().map((invariant) => invariant.name);

		expect(names).toEqual(expect.arrayContaining(ENGINE_INVARIANTS.map((each) => each.name)));
		expect(names).toContain("workers-accounted");
		expect(new Set(names).size).toBe(names.length);
	});

	test("reports a broken invariant by name, run and minute, and stops at the limit", () => {
		let report = runProperty({
			seed: "harness",
			months: 2,
			maxViolations: 3,
			invariants: [
				{
					name: "never-past-a-month",
					watch: () => (world) => (world.data.time > MONTH ? ["the clock passed a month"] : []),
				},
			],
		});

		expect(report.violations).toHaveLength(3);
		expect(report.violations[0]).toMatchObject({
			invariant: "never-past-a-month",
			at: expect.stringMatching(/^harness (at minute|after command)/),
			message: "the clock passed a month",
		});
	});

	test("finds the first difference between two states by path", () => {
		let a = { time: 1, accounts: { x: { balance: 5 } }, list: [1, 2] };

		expect(firstDifference(a, structuredClone(a))).toBeNull();
		expect(firstDifference(a, { ...a, accounts: { x: { balance: 6 } } })).toBe(
			"state.accounts.x.balance (5 against 6)",
		);
		expect(firstDifference(a, { ...a, list: [1, 3] })).toBe("state.list.1 (2 against 3)");
	});
});
