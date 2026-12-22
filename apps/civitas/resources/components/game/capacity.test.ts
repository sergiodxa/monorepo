/**
 * Explaining why a building runs below capacity from its road, highway route and service
 * shares, each reason with the fix it suggests.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import type { Building } from "~/app/services/simulation/types";

import { capacityOf } from "./capacity";
import { localeFor } from "./language";

const ENGLISH = localeFor("en");

/** An operating house on a connected road with full service, for a test to break. */
function house(changes: Partial<Building> = {}): Building {
	return {
		id: "b-1",
		type: "house",
		x: 0,
		y: 0,
		width: 2,
		height: 2,
		owner: "a-1",
		status: "operating",
		network: 1,
		connected: true,
		service: { electricity: 1, water: 1 },
		residents: 3,
		workers: 0,
		...changes,
	};
}

describe("capacityOf", () => {
	test("finds nothing holding back a served, connected building", () => {
		let capacity = capacityOf(ENGLISH, house());

		expect(capacity.reasons).toEqual([]);
		expect(capacity.use?.noun).toBe("residents");
		expect(capacity.use?.filled).toBe(3);
	});

	test("blames a missing road alone, since utilities arrive along roads", () => {
		let reasons = capacityOf(
			ENGLISH,
			house({ network: null, connected: false, service: { electricity: 0, water: 0 } }),
		).reasons;

		expect(reasons).toHaveLength(1);
		expect(reasons[0]).toMatch(/^No road touches it/);
	});

	test("names a road that stops short of the highway", () => {
		expect(capacityOf(ENGLISH, house({ connected: false })).reasons[0]).toMatch(
			/does not reach the highway/,
		);
	});

	test("gives the share of electricity and water it gets", () => {
		let reasons = capacityOf(ENGLISH, house({ service: { electricity: 0.4, water: 0 } })).reasons;

		expect(reasons).toEqual([
			"It gets 40% of the electricity it needs: add a generator or a solar farm to its grid.",
			"It gets 0% of the water it needs: add a water pump to its network.",
		]);
		expect(
			capacityOf(localeFor("es"), house({ service: { electricity: 0.4, water: 1 } })).reasons,
		).toEqual([
			"Recibe 40% de la electricidad que necesita: sumá un generador o un parque solar a su red.",
		]);
	});

	test("waits until construction ends before giving reasons", () => {
		let capacity = capacityOf(
			ENGLISH,
			house({ status: "construction", network: null, residents: 0 }),
		);

		expect(capacity.reasons).toEqual([]);
	});

	test("says how many of a school's or clinic's posts have qualified staff, and how the rest come", () => {
		let staff = { needed: 12, local: 0, regional: 3 };
		let stats = {
			education: { staff },
			healthcare: { staff: { needed: 8, local: 2, regional: 6 } },
		} as unknown as Parameters<typeof capacityOf>[2];
		let school = house({ type: "school", residents: 0, workers: 18 });

		expect(capacityOf(ENGLISH, school, stats).reasons).toEqual([
			expect.stringMatching(/^Qualified teachers fill 25% of the city's teaching posts.*province/),
		]);
		expect(capacityOf(localeFor("es"), school, stats).reasons[0]).toMatch(
			/^Docentes titulados cubren el 25%/,
		);
		expect(capacityOf(ENGLISH, house({ type: "clinic" }), stats).reasons).toEqual([]);
	});
});
