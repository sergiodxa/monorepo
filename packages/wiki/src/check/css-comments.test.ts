/**
 * Tests for taking comments out of a stylesheet: where each one ends, one left open, and the time a
 * stylesheet full of unclosed comments takes.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { expect, test } from "vitest";

import { withoutComments } from "./css-comments.js";

test.each([
	["a{}", "a{}"],
	["a/* b */{}/**/ c{}", "a{} c{}"],
	["/* a /* b */ c{}", " c{}"],
	["/*/ a */b{}", "b{}"],
	["/* a */*{}", "*{}"],
	["a{} /* b{}", "a{} "],
])("reads %s without its comments", (css, expected) => {
	expect(withoutComments(css)).toBe(expected);
});

test("takes linear time over comments nothing closes", () => {
	let start = performance.now();
	expect(withoutComments("/*a".repeat(200_000))).toBe("");
	expect(performance.now() - start).toBeLessThan(1000);
});
