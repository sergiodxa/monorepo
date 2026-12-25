/**
 * The sky is day in light mode and night in dark mode, and goes smoothly from one to the other.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { expect, test } from "vitest";

import { darknessAt } from "~/app/services/game/time";

import { Sky, TURN_SECONDS } from "./sky";

/** The sky of a page that opened in a mode. */
function openIn(isDark: boolean): Sky {
	let sky = new Sky();
	sky.step(0, isDark);
	return sky;
}

test("opens by day in light mode and at night in dark mode", () => {
	expect(darknessAt(openIn(false).hour)).toBe(0);
	expect(darknessAt(openIn(true).hour)).toBe(1);
});

test("stays as it is for as long as the mode does", () => {
	let sky = openIn(false);
	for (let i = 0; i < 600; i++) sky.step(10, false);
	expect(darknessAt(sky.hour)).toBe(0);
});

test.each([false, true])("a change of mode takes a moment, without a jump (dark: %s)", (isDark) => {
	let sky = openIn(!isDark);
	let before = darknessAt(sky.hour);
	for (let time = 0; time < TURN_SECONDS + 0.1; time += 0.05) {
		sky.step(0.05, isDark);
		expect(Math.abs(darknessAt(sky.hour) - before)).toBeLessThan(0.05);
		before = darknessAt(sky.hour);
	}
	expect(before).toBe(isDark ? 1 : 0);
});

test("changing back half way turns from where it was", () => {
	let sky = openIn(false);
	sky.step(0, true);
	sky.step(TURN_SECONDS * 0.3, true);
	let before = darknessAt(sky.hour);
	sky.step(0, false);
	expect(darknessAt(sky.hour)).toBeCloseTo(before);
});
