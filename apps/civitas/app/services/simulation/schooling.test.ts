/**
 * Tests for schooling: stages follow each other without a gap, tracks award known
 * qualifications, score bands are cut at the policy's thresholds, learning keeps every student
 * and follows the instruction they received, and progression rules promote, recover, repeat
 * and drop out whole students.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { createRandom } from "@sdxc/random";
import { describe, expect, test } from "vitest";

import type { ProgressionPolicy } from "./schooling";

import { QUALIFICATIONS } from "./qualifications";
import {
	bandShares,
	EDUCATION_STAGES,
	learn,
	passingShare,
	progressGrade,
	scholarsByTier,
	scoreBands,
	TRACKS,
} from "./schooling";

/** Edges of the preferred configuration: pass 70, scholarship above 90, excellence 95. */
const EDGES = scoreBands([70, 91, 95]);

/** The total of a list of counts. */
function sum(counts: ReadonlyArray<number>): number {
	return counts.reduce((total, count) => total + count, 0);
}

describe("stages and tracks", () => {
	test("each stage begins the year the previous one ends", () => {
		for (let index = 1; index < EDUCATION_STAGES.length; index++) {
			let previous = EDUCATION_STAGES[index - 1];
			let stage = EDUCATION_STAGES[index];
			expect(stage?.entryAge).toBe((previous?.entryAge ?? 0) + (previous?.grades ?? 0));
		}
	});

	test("stages and tracks award qualifications in the catalog", () => {
		for (let stage of EDUCATION_STAGES) {
			if (stage.awards !== null) expect(Object.hasOwn(QUALIFICATIONS, stage.awards)).toBe(true);
		}
		for (let track of Object.values(TRACKS)) {
			expect(Object.hasOwn(QUALIFICATIONS, track.awards)).toBe(true);
			expect(Object.hasOwn(QUALIFICATIONS, track.teacher)).toBe(true);
			expect(EDUCATION_STAGES.find((stage) => stage.id === track.stage)?.tracked).toBe(true);
		}
	});
});

describe("scoreBands", () => {
	test("cuts 1–100 at each threshold, so every threshold is a band's lower edge", () => {
		expect(EDGES).toEqual([1, 70, 91, 95, 101]);
		expect(scoreBands([95, 70, 70, 0, 120])).toEqual([1, 70, 95, 101]);
	});
});

describe("bandShares", () => {
	test("sums to one, and more instruction moves students into the top bands", () => {
		let standard = bandShares(EDGES, 1);
		let more = bandShares(EDGES, 1.2);
		let less = bandShares(EDGES, 0.6);

		expect(sum(standard)).toBeCloseTo(1);
		expect(more.at(-1)).toBeGreaterThan(standard.at(-1) ?? 0);
		expect(less[0]).toBeGreaterThan(standard[0] ?? 0);
	});

	test("instruction beyond the cap raises scores no further", () => {
		expect(bandShares(EDGES, 3)).toEqual(bandShares(EDGES, 1.2));
	});
});

describe("learn", () => {
	test("keeps every student and is deterministic", () => {
		let counts = [40, 120, 30, 10];
		let next = learn(counts, EDGES, 1);

		expect(sum(next)).toBe(200);
		expect(learn(counts, EDGES, 1)).toEqual(next);
		for (let count of next) expect(Number.isInteger(count) && count >= 0).toBe(true);
	});

	test("years of poor instruction lower the share that passes", () => {
		let good = [50, 120, 20, 10];
		let poor = [...good];
		for (let year = 0; year < 6; year++) {
			good = learn(good, EDGES, 1);
			poor = learn(poor, EDGES, 0.5);
		}
		expect(passingShare(poor, EDGES, 70)).toBeLessThan(passingShare(good, EDGES, 70));
	});
});

describe("progressGrade", () => {
	let base: ProgressionPolicy = {
		rule: "strict",
		pass: 70,
		subjectSpread: 8,
		remediationRecovery: 0.5,
		dropout: 0.2,
	};

	test("strict: everyone below the pass recovers or repeats", () => {
		let result = progressGrade([40, 100, 20, 10], EDGES, base, true, createRandom("strict"));

		expect(result.repeating.slice(1)).toEqual([0, 0, 0]);
		expect((result.repeating[0] ?? 0) + (result.promoted[0] ?? 0)).toBe(40);
		expect(result.promoted[0]).toBeGreaterThan(5);
		expect(result.promoted[0]).toBeLessThan(35);
		expect(result.droppedOut).toEqual([0, 0, 0, 0]);
	});

	test("automatic: everyone promotes, whatever their band", () => {
		let result = progressGrade(
			[40, 100, 20, 10],
			EDGES,
			{ ...base, rule: "automatic" },
			true,
			createRandom("automatic"),
		);
		expect(result.promoted).toEqual([40, 100, 20, 10]);
		expect(sum(result.repeating)).toBe(0);
	});

	test("compensatory: a band whose average clears the pass promotes", () => {
		let edges = scoreBands([60, 70, 91, 95]);
		let result = progressGrade(
			[30, 40, 100, 20, 10],
			edges,
			{ ...base, rule: "compensatory", remediationRecovery: 0 },
			true,
			createRandom("compensatory"),
		);

		expect(result.promoted[1]).toBe(40);
		expect(result.repeating[0]).toBe(30);
	});

	test("past compulsory age, some who would repeat leave school instead", () => {
		let result = progressGrade(
			[100, 0, 0, 0],
			EDGES,
			{ ...base, remediationRecovery: 0, dropout: 0.5 },
			false,
			createRandom("dropout"),
		);

		expect(result.droppedOut[0]).toBeGreaterThan(30);
		expect((result.droppedOut[0] ?? 0) + (result.repeating[0] ?? 0)).toBe(100);
	});

	test("accounts for every student under every rule", () => {
		let random = createRandom("progression");
		for (let rule of ["strict", "compensatory", "automatic"] as const) {
			for (let trial = 0; trial < 100; trial++) {
				let counts = EDGES.slice(1).map(() => Math.floor(random.next() * 60));
				let result = progressGrade(counts, EDGES, { ...base, rule }, trial % 2 === 0, random);
				for (let band = 0; band < counts.length; band++) {
					expect(
						(result.promoted[band] ?? 0) +
							(result.repeating[band] ?? 0) +
							(result.droppedOut[band] ?? 0),
					).toBe(counts[band]);
				}
			}
		}
	});
});

describe("scholarsByTier", () => {
	test("counts each student under the highest tier their band reaches", () => {
		let tiers = [
			{ id: "merit", minScore: 91 },
			{ id: "excellence", minScore: 95 },
		];
		expect(scholarsByTier([40, 100, 20, 10], EDGES, tiers)).toEqual({ merit: 20, excellence: 10 });
	});
});
