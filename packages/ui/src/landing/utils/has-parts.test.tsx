/**
 * Checks {@link hasParts}: what counts as a written part, so a root's wrapper appears only
 * when it has something to hold.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import { hasParts } from "./has-parts.js";

describe("hasParts", () => {
	test("treats nothing, booleans and empty lists as no parts", () => {
		expect(hasParts(undefined)).toBe(false);
		expect(hasParts(null)).toBe(false);
		expect(hasParts(false)).toBe(false);
		expect(hasParts("")).toBe(false);
		expect(hasParts([null, [false, undefined]])).toBe(false);
	});

	test("treats text, numbers and elements as parts", () => {
		expect(hasParts("Run passed")).toBe(true);
		expect(hasParts(0)).toBe(true);
		expect(hasParts([null, <span />])).toBe(true);
	});
});
