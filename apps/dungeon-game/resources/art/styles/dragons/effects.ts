/**
 * What moves in the lair of the dragons: the breath that gathers over a vent, and the signs of the riddle of the Sphinx.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Palette } from "../../sprite";
import type { StyleEffects } from "../look";

import { ball, limb } from "../../creatures/figure";
import { animate, around, ring, scatter } from "../../spells/effect";

/** The colors of a sign: the two that are the same, and the one that is safe. */
const SIGNS: Palette = {
	o: "#40142c",
	a: "#ff9078",
	b: "#d84858",
	d: "#d8485850",
	w: "#ffffff",
	g: "#a8fff0",
	h: "#38c8c0",
	D: "#38c8c060",
};

/** The colors of the air over a vent, which takes any color it is laid over. */
const AIR: Palette = { o: "#241c26", a: "#fff4dcb0", b: "#e8d0b880", c: "#c8a89850" };

/** How a sign plays while it is on the floor. */
const LAID = { width: 44, height: 44, anchor: [22, 22], frames: 4, rate: 6, loops: true } as const;

/** The effects of the style. */
export const DRAGONS_EFFECTS: StyleEffects = {
	/** Warm air that gathers over a vent before it puffs. */
	"dragons/gather": animate(
		{ width: 32, height: 34, anchor: [16, 26], frames: 4, rate: 9, loops: true },
		AIR,
		(effect, frame) => {
			for (let index = 0; index < 6; index++) {
				let rise = ((frame / 4 + scatter(index, 41)) % 1) * 18;
				let across = (scatter(index, 42) - 0.5) * 18 + Math.sin(rise * 0.4) * 2;
				let size = 2.8 - rise * 0.08;
				effect.mark(ball(across, -rise, size, size, "aabbcc"[Math.floor(rise / 3)]!));
			}
		},
	),
	/** One of the two signs that are the same: a closed eye with three rays. */
	"dragons/sign-false": animate(LAID, SIGNS, (effect, frame) => {
		effect.mark(ball(0, 0, 19, 19, "d"));
		effect.mark(ring(19, 1.6, frame % 2 === 0 ? "a" : "b"));
		effect.mark(
			limb(
				[
					[-10, -1],
					[-5, 3.4],
					[0, 4.6],
					[5, 3.4],
					[10, -1],
				],
				1.5,
				1.5,
				"a",
			),
		);
		for (let across of [-6, 0, 6]) {
			effect.mark(
				limb(
					[
						[across, 6 - Math.abs(across) * 0.3],
						[across * 1.4, 11],
					],
					1.3,
					0.9,
					"a",
				),
			);
		}
	}),
	/** The other one: an open eye, brighter, with light that turns around it. */
	"dragons/sign-true": animate(LAID, SIGNS, (effect, frame) => {
		effect.mark(ball(0, 0, 19, 19, "D"));
		effect.mark(ring(19, 2, "g", 1, 6, frame / 24));
		effect.mark(
			limb(
				[
					[-11, 0],
					[-5, -5.6],
					[0, -7],
					[5, -5.6],
					[11, 0],
				],
				1.6,
				1.6,
				"g",
			),
		);
		effect.mark(
			limb(
				[
					[-11, 0],
					[-5, 5.6],
					[0, 7],
					[5, 5.6],
					[11, 0],
				],
				1.6,
				1.6,
				"g",
			),
		);
		effect.mark(ball(0, 0, 4, 4, "h"), ball(0, 0, 2, 2, "w"));
		for (let index = 0; index < 4; index++) {
			let [x, y] = around(index / 4 + frame / 16, 14.5);
			effect.mark(ball(x, y, 1.2, 1.2, "w"));
		}
	}),
};
