/**
 * Fafnir, the dragon that sleeps on a treasure: gold all over, with a crown of horns and the red stones of its hoard
 * stuck between its plates. From half of its life on, the plates shine with the fire inside.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Breed } from "../../styles/dragons/breeds";
import type { CreatureDrawing } from "../creature";

import { dragonOf } from "../../styles/dragons/dragon";
import { HEAVY, ownCoatsOf } from "../creature";
import { ball, flat, limb } from "../figure";

/** What only it has, with its plates of a color, which is what changes as the fight goes on. */
function breedOf(plates: string): Breed {
	return {
		head: 104,
		palettes: ownCoatsOf({
			a: "#ffd850",
			b: "#d8942c",
			c: "#84481c",
			d: "#fff0b8",
			e: "#b03048",
			f: "#701c3c",
			i: "#fff8e0",
			I: "#c8a070",
			r: "#7c1c30",
			w: "#ffffff",
			y: "#ffb040",
			x: "#50f0d0",
		}),
		horn: (on, tones) => [
			limb([on(1, -4), on(-2, -11), on(1, -18)], 3, 0.9, tones),
			limb([on(0, 0), on(-9, -5), on(-17, -5), on(-23, -14)], 4.8, 0.9, tones),
			limb([on(-3, 4), on(-11, 4), on(-17, 9)], 3, 0.8, tones),
		],
		lyre: (on, tones) => [
			limb([on(3, -9), on(6, -16), on(4, -24)], 3, 0.9, tones),
			limb([on(7, -6), on(16, -10), on(20, -19), on(16, -27)], 4.8, 0.9, tones),
			limb([on(9, 1), on(18, 1), on(23, 7)], 3, 0.8, tones),
		],
		frill: (on) => [flat([on(-3, 2), on(-13, 3), on(-10, 8), on(-14, 14), on(-1, 10)], plates)],
		ruff: (on) => [flat([on(7, 0), on(17, 1), on(14, 6), on(17, 13), on(6, 9)], plates)],
		plate: (on, { half, lean, tall }) => [
			flat(
				[on(-half * 1.2, 0), on(-half - lean, tall * 0.7), on(-lean, tall * 1.1), on(half, 0)],
				plates,
			),
			ball(...on(-lean * 0.4, tall * 0.36), 1.9, 1.9, "x"),
		],
		tip: (on) => [
			flat([on(-3, 0), on(3, 11), on(7, 4), on(17, 0), on(7, -4), on(3, -11)], plates),
			ball(...on(3, 0), 3, 3, "x"),
		],
		hem: [
			[0.33, 0.16],
			[0.66, 0.16],
		],
	};
}

/** It as it wakes, and with the fire inside. */
const CALM = dragonOf(breedOf("e")).drawing;
const LIT = dragonOf(breedOf("y")).drawing;

/** The drawing of Fafnir. */
export const fafnir: CreatureDrawing = {
	...CALM,
	extras: HEAVY,
	draw: (moment) => (moment.phase === 0 ? CALM : LIT).draw(moment),
};
