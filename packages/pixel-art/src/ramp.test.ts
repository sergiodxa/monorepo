/**
 * Checks that the tones of a color go from dark to light around it, and lean cold and warm.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Color } from "@sdxc/color";
import { unwrap } from "@sdxc/result";
import { expect, expectTypeOf, test } from "vitest";

import { ramp } from "./ramp.js";

/** The lightness, chroma and hue of a color. */
function lchOf(color: string) {
	return unwrap(Color.parse(color)).toOklch();
}

test("the base is the middle tone, and each is lighter than the one before", () => {
	for (let base of ["#3c5cc0", "#e8603c", "#86b43c", "#808080", "#f8cc48", "#0c0814"]) {
		for (let steps of [3, 5, 8]) {
			let tones = ramp(base, steps);
			expect(tones).toHaveLength(steps);
			expect(tones[Math.floor(steps / 2)]).toBe(base);
			let lights = tones.map((tone) => lchOf(tone).l);
			expect([...lights].sort((one, other) => one - other)).toEqual(lights);
			expect(new Set(tones).size).toBe(steps);
		}
	}
});

test("shadows lean to blue and lights to yellow", () => {
	let [dark, , base, , light] = ramp("#4c8030");
	expect(lchOf(dark).h).toBeGreaterThan(lchOf(base).h + 20);
	expect(lchOf(light).h).toBeLessThan(lchOf(base).h - 15);
	let [cold, , , , warm] = ramp("#808080");
	expect(lchOf(cold).h).toBeGreaterThan(220);
	expect(lchOf(warm).h).toBeLessThan(140);
});

test("without a shift a gray stays gray, and opacity goes along", () => {
	for (let tone of ramp("#808080", 5, { shift: 0 })) expect(lchOf(tone).c).toBeLessThan(0.005);
	expect(ramp("#80808080", 3).map((tone) => tone.slice(7))).toEqual(["80", "80", "80"]);
});

test("each tone has its place in the type", () => {
	expectTypeOf(ramp("#ffffff")).toEqualTypeOf<readonly [string, string, string, string, string]>();
	expectTypeOf(ramp("#ffffff", 2)).toEqualTypeOf<readonly [string, string]>();
	expectTypeOf(ramp("#ffffff", 4 as number)).toEqualTypeOf<ReadonlyArray<string>>();
});

test("it refuses what is no color and too few steps", () => {
	expect(() => ramp("blurple")).toThrow("Not a CSS color");
	expect(() => ramp("#ffffff", 1)).toThrow("steps");
	expect(() => ramp("#ffffff", 5, { shift: -1 })).toThrow("shift");
});
