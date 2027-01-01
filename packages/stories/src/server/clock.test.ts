/**
 * Tests the stopped clock: every way of asking for the present answers the same moment, and dates
 * made from a value stay as they are.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { runInNewContext } from "node:vm";

import { expect, test } from "vitest";

import { stopClockScript } from "./clock.js";

const NOW = Date.UTC(2026, 11, 31, 10);

/** What `code` answers in a page whose clock is stopped. */
function evaluate(code: string): unknown {
	return runInNewContext(`${stopClockScript(NOW)}; ${code}`);
}

test("answers one present however it is asked for", () => {
	expect(evaluate("Date.now()")).toBe(NOW);
	expect(evaluate("new Date().getTime()")).toBe(NOW);
	expect(evaluate("new Date(Date()).getTime()")).toBe(NOW);
});

test("keeps dates made from a value, and what a date is", () => {
	expect(evaluate('new Date("2020-01-02").getTime()')).toBe(Date.UTC(2020, 0, 2));
	expect(evaluate("Date.UTC(2020, 0, 2)")).toBe(Date.UTC(2020, 0, 2));
	expect(evaluate("new Date() instanceof Date && new Date().constructor === Date")).toBe(true);
	expect(evaluate("class Day extends Date {}; new Day() instanceof Day")).toBe(true);
});
