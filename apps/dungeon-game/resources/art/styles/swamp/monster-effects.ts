/**
 * What the monsters of the Swamp do that their bodies do not show: a tail that sweeps, a shell that rolls, the ink of the
 * octopus, and the eyes of a slime in the mud.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Point } from "../../creatures/figure";
import type { Palette } from "../../sprite";
import type { StyleEffects } from "../look";

import { ball, curve, limb } from "../../creatures/figure";
import { animate, around, patch } from "../../spells/effect";

/** The colors of the tail of the lizardman, with those of the wind it raises. */
const TAIL: Palette = {
	o: "#14242c",
	a: "#90d880",
	b: "#409868",
	c: "#205c58",
	d: "#ff9c50",
	w: "#ffffff90",
};

/** The colors of the shell of the kappa. */
const SHELL: Palette = { o: "#1c1c24", a: "#e8b870", b: "#a8703c", c: "#643c30", d: "#ffe088" };

/** The colors of the ink. */
const INK: Palette = { o: "#100c1c", a: "#8c74c0", b: "#3c2c60", c: "#241a40", d: "#1c1434d0" };

/** The colors of the mud, and of the eyes in it. */
const MUD: Palette = { o: "#1c1a18", m: "#7c8c44", n: "#444c30", w: "#fff8d0", k: "#1c1a18" };

/** The effects of the monsters. */
export const SWAMP_MONSTER_EFFECTS: StyleEffects = {
	/** The tail as it goes around, from one side to the other of where it aims, to the right. */
	"swamp/tail": animate(
		{ width: 92, height: 92, anchor: [46, 46], frames: 5, rate: 20, loops: false },
		TAIL,
		(effect, frame) => {
			let turn = -0.2 + frame * 0.1;
			let at = (back: number, far: number): Point => around(turn - back, far);
			for (let ghost of [1, 2])
				effect.mark(
					limb(
						curve([at(0.04 * ghost, 24), at(0.05 * ghost, 32), at(0.07 * ghost, 39)]),
						1.6,
						0.6,
						"w",
					),
				);
			effect.draw(
				limb(curve([at(-0.02, 8), at(0, 18), at(0.02, 29), at(0.05, 39)]), 4.6, 1.2, "abc"),
			);
			for (let far of [16, 24, 32]) effect.mark(ball(...at(0.012, far), 1.6, 1.6, "d"));
		},
	),
	/** The shell as it rolls, with its plates going around. */
	"swamp/kappa-shell": animate(
		{ width: 36, height: 32, anchor: [18, 26], frames: 4, rate: 16, loops: true },
		SHELL,
		(effect, frame) => {
			effect.draw(ball(0, -9, 13, 12, "abc"));
			for (let plate = 0; plate < 3; plate++) {
				let across = ((plate * 9 + frame * 2.25) % 27) - 13.5;
				let half = 3.6 * Math.sqrt(Math.max(0.05, 1 - (across / 14) ** 2));
				effect.mark(ball(across * 0.86, -10, half, 5.6, "c"));
				effect.mark(ball(across * 0.86 - 0.4, -10.6, half * 0.7, 4.2, "ab"));
			}
			effect.mark(ball(0, 1, 12, 1.6, "c"), ball(0, 0.4, 12, 1.4, "d"));
		},
	),
	/** The ball of ink in the air. */
	"swamp/ink-ball": animate(
		{ width: 20, height: 20, anchor: [10, 10], frames: 2, rate: 8, loops: true },
		INK,
		(effect, frame) => {
			effect.draw(
				ball(0, 0, 5.4 + frame * 0.4, 5.4 - frame * 0.4, "abc"),
				ball(-5, 3 - frame, 1.8, 1.6, "b"),
			);
		},
	),
	/** The pool it leaves, with a shine that moves over it. */
	"left/ink": animate(
		{ width: 46, height: 46, anchor: [23, 23], frames: 4, rate: 3, loops: true },
		INK,
		(effect, frame) => {
			effect.mark(patch(20, "d", "c"));
			effect.mark(ball(12, -12, 3, 2.4, "c"), ball(-15, 10, 2.6, 2, "c"));
			effect.mark(ball(-6 + frame, -7, 4, 1.4, "a"), ball(6 - frame, 5, 3, 1, "b"));
		},
	),
	/** Two small eyes over the mud, which blink now and then. */
	"swamp/olive-slime-hidden": animate(
		{ width: 28, height: 16, anchor: [14, 10], frames: 8, rate: 4, loops: true },
		MUD,
		(effect, frame) => {
			effect.mark(ball(0, 1, 11, 4, "n"), ball(-1, 0.4, 8, 2.6, "m"));
			for (let x of [-3.4, 3.4]) {
				if (frame === 6) effect.mark(ball(x, -1.2, 2, 0.8, "k"));
				else {
					effect.draw(ball(x, -1.6, 2.2, 2.2, "w"));
					effect.mark(ball(x + (frame < 3 ? -0.5 : 0.5), -1.5, 0.9, 1.2, "k"));
				}
			}
		},
	),
};
