/**
 * Tests for qualifications: the catalog is consistent, holders satisfy what their
 * qualification implies, and every move of qualified people keeps each band's qualified count
 * within its cohort while accounting for every person.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { createRandom } from "@sdxc/random";
import { describe, expect, test } from "vitest";

import type { QualifiedPopulation } from "./qualifications";

import { AGE_BANDS } from "./demography";
import {
	addToBand,
	awardQualification,
	emptyQualified,
	isConsistent,
	moveBetweenBands,
	QUALIFICATION_ORDER,
	QUALIFICATIONS,
	qualificationMix,
	qualifiedIn,
	satisfies,
	seedQualified,
	unqualifiedIn,
	withdrawFromBand,
} from "./qualifications";

/** A seven-band population with a few qualified residents in the working-age bands. */
function samplePopulation(): { cohorts: number[]; qualified: QualifiedPopulation } {
	let cohorts = [100, 200, 300, 500, 400, 150, 50];
	let qualified = emptyQualified(cohorts.length);
	qualified.primary = [0, 0, 120, 100, 150, 80, 30];
	qualified.secondary = [0, 0, 60, 200, 120, 30, 5];
	qualified.teacher = [0, 0, 0, 20, 25, 5, 0];
	qualified.nurse = [0, 0, 1, 15, 10, 2, 0];
	return { cohorts, qualified };
}

/** Everyone counted in a band: the unqualified plus each qualification's holders. */
function bandTotal(cohorts: number[], qualified: QualifiedPopulation, band: number): number {
	return unqualifiedIn(cohorts, qualified, band) + qualifiedIn(qualified, band);
}

describe("the catalog", () => {
	test("lists every qualification once, in a fixed order", () => {
		expect(new Set(QUALIFICATION_ORDER).size).toBe(QUALIFICATION_ORDER.length);
		expect([...QUALIFICATION_ORDER].sort()).toEqual(Object.keys(QUALIFICATIONS).sort());
	});

	test("every qualification keys itself, implies known ones, and pays at least the base wage", () => {
		for (let id of QUALIFICATION_ORDER) {
			let qualification = QUALIFICATIONS[id];
			expect(qualification?.id).toBe(id);
			for (let implied of qualification?.implies ?? []) {
				expect(Object.hasOwn(QUALIFICATIONS, implied)).toBe(true);
			}
			expect(qualification?.wageFactor).toBeGreaterThanOrEqual(1);
		}
	});

	test("no qualification implies itself through a chain", () => {
		for (let id of QUALIFICATION_ORDER) {
			for (let implied of QUALIFICATIONS[id]?.implies ?? []) {
				expect(satisfies(implied, id)).toBe(false);
			}
		}
	});

	test("a qualification is never listed before one it implies", () => {
		for (let [index, id] of QUALIFICATION_ORDER.entries()) {
			for (let implied of QUALIFICATIONS[id]?.implies ?? []) {
				expect(QUALIFICATION_ORDER.indexOf(implied)).toBeLessThan(index);
			}
		}
	});
});

describe("satisfies", () => {
	test("a holder satisfies its own qualification and everything it implies, transitively", () => {
		expect(satisfies("physician", "physician")).toBe(true);
		expect(satisfies("physician", "secondary-biology")).toBe(true);
		expect(satisfies("physician", "secondary")).toBe(true);
		expect(satisfies("physician", "primary")).toBe(true);
	});

	test("a lower or unrelated qualification does not satisfy a higher one", () => {
		expect(satisfies("secondary", "physician")).toBe(false);
		expect(satisfies("nurse", "physician")).toBe(false);
		expect(satisfies("secondary-computing", "secondary-electrical")).toBe(false);
	});

	test("anyone satisfies a position that needs no qualification", () => {
		expect(satisfies(null, null)).toBe(true);
		expect(satisfies("teacher", null)).toBe(true);
		expect(satisfies(null, "primary")).toBe(false);
	});

	test("an unknown qualification satisfies only itself", () => {
		expect(satisfies("astronaut", "astronaut")).toBe(true);
		expect(satisfies("astronaut", "primary")).toBe(false);
	});
});

describe("isConsistent", () => {
	test("accepts whole, non-negative counts within each cohort", () => {
		let { cohorts, qualified } = samplePopulation();
		expect(isConsistent(cohorts, qualified)).toBe(true);
	});

	test("refuses a band with more qualified people than residents", () => {
		let { cohorts, qualified } = samplePopulation();
		qualified.primary = [0, 0, 300, 100, 150, 80, 30];
		expect(isConsistent(cohorts, qualified)).toBe(false);
	});

	test("refuses fractions, negatives, unknown qualifications and wrong band counts", () => {
		let { cohorts, qualified } = samplePopulation();
		expect(isConsistent(cohorts, { ...qualified, nurse: [0, 0, 0.5, 0, 0, 0, 0] })).toBe(false);
		expect(isConsistent(cohorts, { ...qualified, nurse: [0, 0, -1, 0, 0, 0, 0] })).toBe(false);
		expect(isConsistent(cohorts, { ...qualified, astronaut: [0, 0, 1, 0, 0, 0, 0] })).toBe(false);
		expect(isConsistent(cohorts, { ...qualified, nurse: [0, 0, 1] })).toBe(false);
	});
});

describe("withdrawFromBand", () => {
	test("takes qualified and unqualified people in proportion, keeping the band whole", () => {
		let { cohorts, qualified } = samplePopulation();
		let removed = withdrawFromBand(cohorts, qualified, 3, 100);

		expect(removed).toBe(100);
		expect(cohorts[3]).toBe(400);
		expect(qualified.secondary?.[3]).toBe(160);
		expect(qualified.primary?.[3]).toBe(80);
		expect(qualified.teacher?.[3]).toBe(16);
		expect(qualified.nurse?.[3]).toBe(12);
		expect(isConsistent(cohorts, qualified)).toBe(true);
	});

	test("never removes more people than the band holds", () => {
		let { cohorts, qualified } = samplePopulation();
		let removed = withdrawFromBand(cohorts, qualified, 6, 80);

		expect(removed).toBe(50);
		expect(cohorts[6]).toBe(0);
		for (let id of QUALIFICATION_ORDER) expect(qualified[id]?.[6] ?? 0).toBe(0);
	});

	test("keeps every band consistent through thousands of random withdrawals", () => {
		let random = createRandom("withdrawals");
		let { cohorts, qualified } = samplePopulation();
		for (let step = 0; step < 2_000; step++) {
			let band = Math.floor(random.next() * cohorts.length);
			let before = bandTotal(cohorts, qualified, band);
			let removed = withdrawFromBand(cohorts, qualified, band, Math.floor(random.next() * 7));
			expect(bandTotal(cohorts, qualified, band)).toBe(before - removed);
			expect(cohorts[band]).toBe(before - removed);
			if (step % 50 === 0) addToBand(cohorts, qualified, band, 40, { primary: 1, nurse: 1 });
		}
		expect(isConsistent(cohorts, qualified)).toBe(true);
	});
});

describe("moveBetweenBands", () => {
	test("carries each qualification along with the people who age", () => {
		let { cohorts, qualified } = samplePopulation();
		let moved = moveBetweenBands(cohorts, qualified, 4, 5, 40);

		expect(moved).toBe(40);
		expect(cohorts[4]).toBe(360);
		expect(cohorts[5]).toBe(190);
		expect(qualified.primary?.[5]).toBe(95);
		expect(qualified.secondary?.[5]).toBe(42);
		expect(qualified.teacher?.[5]).toBe(7);
		expect(qualified.nurse?.[5]).toBe(3);
		expect(isConsistent(cohorts, qualified)).toBe(true);
	});
});

describe("addToBand", () => {
	test("adds arrivals with their qualification mix, the rest unqualified", () => {
		let { cohorts, qualified } = samplePopulation();
		addToBand(cohorts, qualified, 3, 10, { physician: 0.1, secondary: 0.5 });

		expect(cohorts[3]).toBe(510);
		expect(qualified.physician?.[3]).toBe(1);
		expect(qualified.secondary?.[3]).toBe(205);
		expect(isConsistent(cohorts, qualified)).toBe(true);
	});

	test("arrivals in small groups bring rare qualifications in proportion over time", () => {
		let mix = { teacher: 0.04, nurse: 0.025, secondary: 0.5 };
		let arrive = (random?: ReturnType<typeof createRandom>) => {
			let { cohorts, qualified } = samplePopulation();
			let before = { teacher: qualified.teacher?.[3] ?? 0, nurse: qualified.nurse?.[3] ?? 0 };
			for (let group = 0; group < 200; group++) addToBand(cohorts, qualified, 3, 3, mix, random);
			return {
				teacher: (qualified.teacher?.[3] ?? 0) - before.teacher,
				nurse: (qualified.nurse?.[3] ?? 0) - before.nurse,
				consistent: isConsistent(cohorts, qualified),
			};
		};
		let drawn = arrive(createRandom("arrivals"));

		expect(arrive()).toMatchObject({ teacher: 0, nurse: 0 });
		expect(drawn.teacher).toBeGreaterThan(12);
		expect(drawn.teacher).toBeLessThan(36);
		expect(drawn.nurse).toBeGreaterThan(6);
		expect(drawn.nurse).toBeLessThan(26);
		expect(drawn.consistent).toBe(true);
	});

	test("ignores shares of unknown qualifications, adding those people unqualified", () => {
		let { cohorts, qualified } = samplePopulation();
		addToBand(cohorts, qualified, 3, 10, { astronaut: 1 });

		expect(cohorts[3]).toBe(510);
		expect(qualified.astronaut).toBeUndefined();
		expect(unqualifiedIn(cohorts, qualified, 3)).toBe(175);
	});
});

describe("awardQualification", () => {
	test("moves holders up to the awarded qualification without changing the band's size", () => {
		let { cohorts, qualified } = samplePopulation();
		let awarded = awardQualification(cohorts, qualified, 2, "primary", "secondary", 30);

		expect(awarded).toBe(30);
		expect(cohorts[2]).toBe(300);
		expect(qualified.primary?.[2]).toBe(90);
		expect(qualified.secondary?.[2]).toBe(90);
	});

	test("awards from the unqualified when `from` is null, at most as many as there are", () => {
		let { cohorts, qualified } = samplePopulation();
		let unqualified = unqualifiedIn(cohorts, qualified, 2);
		let awarded = awardQualification(cohorts, qualified, 2, null, "primary", unqualified + 50);

		expect(awarded).toBe(unqualified);
		expect(unqualifiedIn(cohorts, qualified, 2)).toBe(0);
		expect(isConsistent(cohorts, qualified)).toBe(true);
	});

	test("awards nobody an unknown qualification", () => {
		let { cohorts, qualified } = samplePopulation();
		expect(awardQualification(cohorts, qualified, 2, null, "astronaut", 5)).toBe(0);
		expect(qualified.astronaut).toBeUndefined();
	});
});

describe("qualificationMix", () => {
	test("children hold nothing, and adults hold a mix that leaves some unqualified", () => {
		let [infants, children, youths, adults] = AGE_BANDS;
		if (
			infants === undefined ||
			children === undefined ||
			youths === undefined ||
			adults === undefined
		) {
			throw new Error("missing bands");
		}

		expect(qualificationMix(infants)).toEqual({});
		expect(qualificationMix(children).primary).toBeCloseTo(0.3);
		let shares = Object.values(qualificationMix(adults));
		expect(shares.reduce((sum, share) => sum + share, 0)).toBeLessThan(1);
		expect(qualificationMix(adults).teacher).toBeGreaterThan(0);
		expect(qualificationMix(adults).nurse).toBeGreaterThan(0);
	});

	test("every mix names known qualifications", () => {
		for (let band of AGE_BANDS) {
			for (let id of Object.keys(qualificationMix(band))) {
				expect(Object.hasOwn(QUALIFICATIONS, id)).toBe(true);
			}
		}
	});
});

describe("seedQualified", () => {
	test("gives existing residents the typical mix without changing the cohorts", () => {
		let cohorts = [100, 200, 300, 500, 400, 150, 50];
		let qualified = seedQualified(cohorts, AGE_BANDS);

		expect(cohorts).toEqual([100, 200, 300, 500, 400, 150, 50]);
		expect(isConsistent(cohorts, qualified)).toBe(true);
		expect(qualified.primary?.[1]).toBe(60);
		expect(qualified.teacher?.[3]).toBeGreaterThan(0);
	});
});
