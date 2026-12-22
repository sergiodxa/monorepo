/**
 * The pull of schools and care on migration: judged by shares at any size, light for a hamlet,
 * and heavy enough in a large city that one without them keeps few arrivals and loses homes.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import { serviceAccess } from "./service-pull";

/** Stats with `seated` of 100 pupils in school and `given` of 100 units of care given. */
function stats(seated: number, given: number) {
	return {
		education: { students: 100, enrolled: seated },
		healthcare: { demand: 100, treated: given },
	} as unknown as Parameters<typeof serviceAccess>[0];
}

describe("service access", () => {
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
