/**
 * Regional recruitment: how fast the posts a city's residents leave unfilled are hired from the
 * rest of the province, and how regional staff leave once residents can do the work.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import { nextRegional } from "./recruitment";

describe("regional recruitment", () => {
	test("hires a third of the unfilled posts each month, one at least, up to the gap", () => {
		let path = [0];
		for (let month = 0; month < 8; month++) path.push(nextRegional(path.at(-1) ?? 0, 12.6, 0));

		expect(path).toEqual([0, 5, 8, 10, 11, 12, 13, 13, 13]);
		expect(nextRegional(0, 0.4, 0)).toBe(1);
	});

	test("hires only for the posts residents leave, and lets the rest go at once", () => {
		expect(nextRegional(0, 12, 12)).toBe(0);
		expect(nextRegional(10, 12, 8)).toBe(4);
		expect(nextRegional(10, 0, 0)).toBe(0);
	});
});
