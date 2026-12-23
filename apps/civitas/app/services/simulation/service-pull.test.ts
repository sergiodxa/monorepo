/**
 * The pull of schools and care on migration: judged by shares at any size, light for a hamlet,
 * and heavy enough in a large city that one without them keeps few arrivals and loses homes.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import { wasteArrivals, wasteLeavers } from "./class-income";
import { currentAccess, FELT_RULES, nextRepute, serviceAccess, WASTE_WEIGHT } from "./service-pull";

/** Stats with `seated` of 100 pupils in school and `given` of 100 units of care given. */
function stats(seated: number, given: number) {
	return {
		education: { students: 100, enrolled: seated },
		healthcare: { demand: 100, treated: given },
	} as unknown as Parameters<typeof serviceAccess>[0];
}

describe("service access", () => {
	test("a large city buried in uncollected waste loses arrivals and homes, as it sees them today", () => {
		let clean = serviceAccess(stats(100, 100), 1_000_000, "light", undefined, 1);
		let dirty = serviceAccess(stats(100, 100), 1_000_000, "light", undefined, 0);
		let felt = serviceAccess(stats(100, 100), 1_000_000, "felt", { school: 1, care: 1 }, 0);

		expect(clean).toMatchObject({ clean: 1, pull: 1, leaving: 0 });
		expect(dirty.pull).toBeCloseTo(1 - WASTE_WEIGHT, 3);
		expect(dirty.leaving).toBeGreaterThan(0);
		expect(felt.pull).toBeCloseTo(1 - FELT_RULES.wasteRepel, 3);
		expect(felt.leaving).toBeCloseTo(FELT_RULES.wasteDeparture, 5);
	});

	test("under felt rules a buried town turns newcomers away and loses homes whatever its size", () => {
		let town = serviceAccess(stats(100, 100), 2_000, "felt", { school: 1, care: 1 }, 0);

		expect(town.pull).toBeLessThan(0.05);
		expect(town.settling).toBeLessThan(0.05);
		expect(town.leaving).toBeCloseTo(FELT_RULES.wasteDeparture, 5);
	});

	test("a few streets waiting a day or two for collection barely touch arrivals or homes", () => {
		let late = serviceAccess(stats(100, 100), 2_000, "felt", { school: 1, care: 1 }, 0.98);

		expect(late.pull).toBeGreaterThan(0.97);
		expect(late.leaving).toBeLessThan(0.0005);
	});

	test("a city with every pupil seated and all care given keeps every arrival and every home", () => {
		expect(serviceAccess(stats(100, 100), 1_000_000)).toMatchObject({ pull: 1, leaving: 0 });
	});

	test("a hamlet without schools or care still keeps nearly every arrival", () => {
		let hamlet = serviceAccess(stats(0, 0), 40);

		expect(hamlet.pull).toBeGreaterThan(0.98);
		expect(hamlet.pull).toBeLessThan(1);
	});

	test("the pull builds up with size, so a large city needs its services", () => {
		let sizes = [200, 2_000, 20_000, 2_000_000].map((residents) =>
			serviceAccess(stats(0, 0), residents),
		);

		let pulls = sizes.map((each) => each.pull);

		expect(pulls.every((pull, index) => index === 0 || pull < (pulls[index - 1] ?? 0))).toBe(true);
		expect(sizes[1]?.pull).toBeCloseTo(0.6);
		expect(sizes[3]?.pull).toBeLessThan(0.21);
		expect(sizes[3]?.leaving).toBeGreaterThan(0.0015);
	});

	test("judges shares, so twice the pupils and seats weigh the same", () => {
		let doubled = {
			education: { students: 200, enrolled: 100 },
			healthcare: { demand: 200, treated: 150 },
		} as unknown as Parameters<typeof serviceAccess>[0];

		expect(serviceAccess(doubled, 5_000).pull).toBeCloseTo(
			serviceAccess(stats(50, 75), 5_000).pull,
		);
	});

	test("a city where nobody needs a service has full access to it", () => {
		let empty = {
			education: { students: 0, enrolled: 0 },
			healthcare: { demand: 0, treated: 0 },
		} as unknown as Parameters<typeof serviceAccess>[0];

		expect(serviceAccess(empty, 5_000)).toMatchObject({ school: 1, care: 1, pull: 1 });
	});
});

describe("felt rules", () => {
	test("a village of a few hundred without schools or care barely notices", () => {
		let village = serviceAccess(stats(0, 0), 500, "felt");

		expect(village.pull).toBeGreaterThan(0.95);
	});

	test("a town of ten thousand without them keeps a quarter of its arrivals once word has spread", () => {
		let town = serviceAccess(stats(0, 0), 10_000, "felt", { school: 0, care: 0 });
		let city = serviceAccess(stats(0, 0), 100_000, "felt", { school: 0, care: 0 });

		expect(town.pull).toBe(FELT_RULES.floor);
		expect(city.pull).toBe(FELT_RULES.floor);
		expect(town.leaving).toBeGreaterThan(0.004);
	});

	test("judges what the region has heard, and says where the pull will settle", () => {
		let heardWell = serviceAccess(stats(0, 0), 10_000, "felt", { school: 1, care: 1 });

		expect(heardWell.pull).toBe(1);
		expect(heardWell.settling).toBe(FELT_RULES.floor);
	});

	test("counts care given in another town as given", () => {
		let referred = {
			education: { students: 100, enrolled: 100 },
			healthcare: { demand: 100, treated: 40, referred: 60 },
		} as unknown as Parameters<typeof serviceAccess>[0];

		expect(serviceAccess(referred, 10_000, "felt").care).toBe(1);
		expect(serviceAccess(referred, 10_000, "light").care).toBeCloseTo(0.7);
	});
});

describe("care as families judge it", () => {
	/** Stats where `visits` of primary care are given and every other kind is sent away. */
	function byKind(visits: number) {
		let kind = (need: number, treated: number, referred: number) => ({
			need,
			treated,
			referred,
			unreached: need - treated - referred,
			full: 0,
			blocked: 0,
		});
		return {
			education: { students: 0, enrolled: 0 },
			healthcare: {
				demand: 1_000,
				treated: visits,
				referred: 900,
				byKind: {
					primary: kind(100, visits, 0),
					emergency: kind(10, 0, 10),
					diagnostics: kind(10, 0, 10),
					inpatient: kind(10, 0, 10),
					surgery: kind(1, 0, 1),
					intensive: kind(1, 0, 1),
				},
			},
		} as unknown as Parameters<typeof currentAccess>[0];
	}

	test("a town without a health post reads as giving no care, whatever the province takes", () => {
		expect(currentAccess(byKind(0)).care).toBe(0);
		expect(currentAccess(byKind(100)).care).toBe(1);
		expect(currentAccess(byKind(50)).care).toBeCloseTo(0.5);
	});
});

describe("repute", () => {
	test("bad news takes half a year to spread most of the way", () => {
		let heard = { school: 1, care: 1 };
		let weeks = 0;
		while (heard.school > 0.05) {
			heard = nextRepute(heard, { school: 0, care: 1 });
			weeks++;
		}

		expect(weeks).toBeGreaterThan(FELT_RULES.fallWeeks - 4);
		expect(weeks).toBeLessThan(FELT_RULES.fallWeeks + 4);
		expect(heard.care).toBe(1);
	});

	test("good news travels back faster than bad news spread", () => {
		let fell = nextRepute({ school: 1, care: 1 }, { school: 0, care: 0 });
		let rose = nextRepute({ school: 0, care: 0 }, { school: 1, care: 1 });

		expect(rose.school).toBeGreaterThan(1 - fell.school);
	});

	test("a city never heard of is heard of as fully served", () => {
		expect(nextRepute(undefined, { school: 1, care: 1 })).toEqual({ school: 1, care: 1 });
	});
});

describe("waste by class", () => {
	test("a buried city still draws the poor and turns the better-off away, a clean one keeps everyone", () => {
		let mix = [0.1, 0.2, 0.3, 0.2, 0.1, 0.05, 0.03, 0.02];
		let buried = wasteArrivals(mix, 1);

		expect(wasteArrivals(mix, 0)).toEqual(mix);
		expect(buried.slice(0, 2)).toEqual([0.1, 0.2]);
		expect(buried[2]).toBeGreaterThan(0.15);
		expect(buried.slice(5).every((share) => share === 0)).toBe(true);
	});

	test("the better-off leave a dirty city fastest and the poor stay", () => {
		let leavers = wasteLeavers([1_000, 1_000, 1_000, 1_000, 1_000, 1_000, 1_000, 1_000], 1);
		let rates = leavers.map((count) => count / 1_000);

		expect(wasteLeavers([1_000, 1_000], 0)).toEqual([0, 0]);
		expect(rates.slice(0, 2)).toEqual([0, 0]);
		expect(rates.every((rate, index) => index === 0 || rate >= (rates[index - 1] ?? 0))).toBe(true);
		expect(rates[7]).toBeGreaterThan(rates[3] ?? 0);
	});
});
