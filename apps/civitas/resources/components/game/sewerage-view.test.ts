/**
 * The sanitation view's reading of the engine's sewerage: which colour each building takes, the
 * legend's counts, and when a new day means the view must ask again.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import type { Sewerage } from "~/app/services/simulation/sewerage";

import { DAY } from "~/app/services/simulation/calendar";

import { dayTurned, sewageCounts, sewageFate } from "./sewerage-view";

/** A building's entry with `service` and `sewered`, making a day's household sewage. */
function entry(sewered: boolean, service: number) {
	return { sewered, wastewater: 1.2, service, cause: null };
}

describe("sewageFate", () => {
	test("tells treated, untreated, cesspit and overflowing apart", () => {
		expect(sewageFate(entry(true, 1))).toBe("treated");
		expect(sewageFate(entry(true, 0.4))).toBe("untreated");
		expect(sewageFate(entry(false, 1))).toBe("cesspit");
		expect(sewageFate(entry(false, 0.7))).toBe("overflowing");
	});

	test("leaves buildings that make no sewage, or that the report lacks, uncoloured", () => {
		expect(sewageFate(undefined)).toBe("none");
		expect(sewageFate({ ...entry(true, 0), wastewater: 0 })).toBe("none");
	});
});

test("counts the buildings of each fate for the legend", () => {
	let sewerage: Sewerage = {
		day: 3,
		buildings: {
			a: entry(true, 1),
			b: entry(true, 1),
			c: entry(true, 0),
			d: entry(false, 0.5),
		},
		networks: [],
		onSite: { buildings: 1, wastewater: 1.2, absorbed: 0.6, overflow: 0.6 },
	};
	expect(sewageCounts(sewerage)).toEqual({
		treated: 2,
		untreated: 1,
		cesspit: 0,
		overflowing: 1,
		none: 0,
	});
});

test("asks again only once the clock passes midnight", () => {
	expect(dayTurned(DAY - 10, DAY - 1)).toBe(false);
	expect(dayTurned(DAY - 10, DAY)).toBe(true);
	expect(dayTurned(DAY * 3 + 5, DAY * 5)).toBe(true);
});
