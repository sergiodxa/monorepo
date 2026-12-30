/**
 * Every style of floors has an air that can be told from the others, quiet enough to stay under the
 * music and the warnings, and with small sounds too far apart to become a rhythm.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { expect, test } from "vitest";

import type { StyleId } from "~/app/services/game/world/types";

import { STYLE_IDS } from "~/app/services/game/world/types";

import { warningOf } from "../sound-voices";
import { loudnessOf, renderSound } from "../sounds";

import { AIRS, detailsOfAir } from "./airs";

/** The level of some decibels. */
function levelAt(decibels: number): number {
	return 10 ** (decibels / 20);
}

test("no two styles sound the same", () => {
	let airs = STYLE_IDS.map((style) => JSON.stringify(AIRS[style]));

	expect(new Set(airs).size).toBe(STYLE_IDS.length);
});

test.each(STYLE_IDS)("the beds of %s stay low, all of them together", (style: StyleId) => {
	let power = AIRS[style].layers.reduce((sum, { level }) => sum + levelAt(level) ** 2, 0);

	expect(10 * Math.log10(power)).toBeLessThan(-12);
	expect(AIRS[style].layers.length).toBeLessThanOrEqual(2);
});

test("a small sound at its closest is far softer than a warning at its farthest in the room", () => {
	let warning = loudnessOf(renderSound(warningOf("wolf")!, 0)) * 0.5 * 0.25;

	for (let style of STYLE_IDS) {
		for (let { name, volume } of AIRS[style].details) {
			expect(loudnessOf(renderSound(name, 0)) * volume, `${style} ${name}`).toBeLessThan(warning);
		}
	}
});

test("small sounds come at no fixed pace", () => {
	for (let style of STYLE_IDS) {
		let [least, most] = AIRS[style].gap;
		expect(least, style).toBeGreaterThanOrEqual(1.5);
		expect(most, style).toBeGreaterThan(least * 2);
	}
});

test("a style names each of its small sounds once", () => {
	expect(detailsOfAir("caves")).toEqual(["air-drop", "air-pebble"]);
});
