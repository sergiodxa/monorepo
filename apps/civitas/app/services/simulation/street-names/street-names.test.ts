/**
 * Checks every country's street names: unique within the country, trimmed, and listed under the
 * country's own code, so a city never names two streets alike.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import { STREET_NAME_LISTS } from "./index";

describe("street names", () => {
	for (let [code, list] of Object.entries(STREET_NAME_LISTS)) {
		test(`${code} lists each name once, trimmed`, () => {
			let names = list.groups.flatMap((group) => group.names);
			expect(list.country).toBe(code);
			expect(new Set(names).size).toBe(names.length);
			expect(names.filter((name) => name.trim() !== name || name === "")).toEqual([]);
		});
	}

	test("Argentina has enough names to suggest for a large city", () => {
		let names = STREET_NAME_LISTS.ar?.groups.flatMap((group) => group.names) ?? [];
		expect(names.length).toBeGreaterThanOrEqual(700);
	});
});
