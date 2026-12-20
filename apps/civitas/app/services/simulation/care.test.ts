/**
 * Tests for care needs: the table covers every age once, needs follow the age mix rather than
 * the head count, births bring prenatal and maternity care, and monthly episodes are whole,
 * seeded and average a twelfth of the yearly need.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { createRandom } from "@sdxc/random";
import { describe, expect, test } from "vitest";

import type { AgeBand } from "./demography";

import {
	CARE_NEED,
	CARE_SERVICE_ORDER,
	CARE_SERVICES,
	careNeedByBand,
	monthlyEpisodes,
	needPerResident,
	PRENATAL_VISITS_PER_BIRTH,
	totalNeed,
	urgentNeed,
} from "./care";
import { AGE_BANDS } from "./demography";

/** Single-year bands through 24, then the adult bands: the shape education will need. */
const SINGLE_YEAR_BANDS: ReadonlyArray<AgeBand> = [
	...Array.from({ length: 25 }, (_, age) => ({
		label: String(age),
		from: age,
		to: age + 1,
		mortality: 0,
		fertility: age >= 15 ? 0.035 : 0,
		participation: 0,
	})),
	...AGE_BANDS.slice(3),
];

describe("the table", () => {
	test("every service's ranges run from age 0 to no upper age without gaps", () => {
		for (let service of CARE_SERVICE_ORDER) {
			let ranges = CARE_NEED[service];
			if (CARE_SERVICES[service].perBirth !== undefined) {
				expect(ranges).toEqual([]);
				continue;
			}
			expect(ranges[0]?.from).toBe(0);
			expect(ranges.at(-1)?.to).toBe(Infinity);
			for (let index = 1; index < ranges.length; index++) {
				expect(ranges[index]?.from).toBe(ranges[index - 1]?.to);
			}
			for (let range of ranges) expect(range.perYear).toBeGreaterThanOrEqual(0);
		}
	});

	test("urgent shares are fractions, and emergencies are always urgent", () => {
		for (let service of CARE_SERVICE_ORDER) {
			let share = CARE_SERVICES[service].urgentShare;
			expect(share).toBeGreaterThanOrEqual(0);
			expect(share).toBeLessThanOrEqual(1);
		}
		expect(CARE_SERVICES.emergency.urgentShare).toBe(1);
	});
});

describe("needPerResident", () => {
	test("averages the ranges a band spans, year by year", () => {
		let band = { label: "0–9", from: 0, to: 10, mortality: 0, fertility: 0, participation: 0 };
		let early = CARE_NEED.consultation.find((range) => range.from === 0)?.perYear ?? 0;
		let later = CARE_NEED.consultation.find((range) => range.from === 5)?.perYear ?? 0;

		expect(needPerResident("consultation", band)).toBeCloseTo((early * 5 + later * 5) / 10);
	});

	test("an open-ended band takes the rate at its lower age", () => {
		let oldest = AGE_BANDS.at(-1);
		if (oldest === undefined) throw new Error("no bands");
		expect(needPerResident("bed-day", oldest)).toBe(CARE_NEED["bed-day"].at(-1)?.perYear);
	});
});

describe("careNeedByBand", () => {
	test("an ageing city needs more care than a young one of the same size", () => {
		let young = [300, 300, 200, 150, 50, 0, 0];
		let old = [50, 50, 100, 200, 250, 250, 100];
		let youngNeed = careNeedByBand(young);
		let oldNeed = careNeedByBand(old);

		for (let service of ["bed-day", "medicine", "surgery", "intensive-care"] as const) {
			expect(totalNeed(oldNeed[service])).toBeGreaterThan(totalNeed(youngNeed[service]));
		}
	});

	test("prenatal and maternity care follow births, booked to the mothers' bands", () => {
		let cohorts = [0, 0, 1_000, 1_000, 0, 0, 0];
		let need = careNeedByBand(cohorts);
		let births = 1_000 * 0.035 + 1_000 * 0.055;

		expect(totalNeed(need.maternity)).toBeCloseTo(births);
		expect(totalNeed(need.prenatal)).toBeCloseTo(births * PRENATAL_VISITS_PER_BIRTH);
		expect(need.maternity[2]).toBeCloseTo(35);
		expect(need.maternity[0]).toBe(0);
	});

	test("works with any band layout, such as single years through 24", () => {
		let cohorts = SINGLE_YEAR_BANDS.map(() => 10);
		let need = careNeedByBand(cohorts, SINGLE_YEAR_BANDS);

		expect(need.consultation).toHaveLength(SINGLE_YEAR_BANDS.length);
		expect(need.consultation[0]).toBeCloseTo(10 * (CARE_NEED.consultation[0]?.perYear ?? 0));
	});
});

describe("urgentNeed", () => {
	test("is each service's need times its urgent share, by band", () => {
		let cohorts = [100, 100, 100, 100, 100, 100, 100];
		let need = careNeedByBand(cohorts);
		let urgent = urgentNeed(need);

		expect(urgent[6]).toBeCloseTo(
			CARE_SERVICE_ORDER.reduce(
				(sum, service) => sum + (need[service][6] ?? 0) * CARE_SERVICES[service].urgentShare,
				0,
			),
		);
	});
});

describe("monthlyEpisodes", () => {
	test("draws whole episodes that average a twelfth of the yearly need", () => {
		let cohorts = [120, 250, 300, 500, 400, 150, 60];
		let need = careNeedByBand(cohorts);
		let random = createRandom("care");
		let months = 600;
		let sums = Object.fromEntries(CARE_SERVICE_ORDER.map((service) => [service, 0]));
		for (let month = 0; month < months; month++) {
			let episodes = monthlyEpisodes(need, random);
			for (let service of CARE_SERVICE_ORDER) {
				for (let count of episodes[service]) expect(Number.isInteger(count)).toBe(true);
				sums[service] = (sums[service] ?? 0) + totalNeed(episodes[service]);
			}
		}

		for (let service of CARE_SERVICE_ORDER) {
			let expected = totalNeed(need[service]) / 12;
			expect((sums[service] ?? 0) / months).toBeCloseTo(expected, expected > 10 ? -1 : 0);
		}
	});

	test("the same seed draws the same episodes", () => {
		let need = careNeedByBand([10, 20, 30, 40, 30, 20, 10]);
		expect(monthlyEpisodes(need, createRandom("seed"))).toEqual(
			monthlyEpisodes(need, createRandom("seed")),
		);
	});
});
