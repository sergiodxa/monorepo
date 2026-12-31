/**
 * The tail as it goes around, from one side to the other of where it aims, to the right. One of the effects of
 * the monsters of the swamp.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Point } from "../../../creatures/figure";
import type { Palette } from "../../../sprite";

import { ball, curve, limb } from "../../../creatures/figure";
import { animate, around } from "../../../spells/effect";

/** The colors of the tail of the lizardman, with those of the wind it raises. */
const TAIL: Palette = {
	o: "#14242c",
	a: "#90d880",
	b: "#409868",
	c: "#205c58",
	d: "#ff9c50",
	w: "#ffffff90",
};

/** The tail as it goes around, from one side to the other of where it aims, to the right. */
export const tail = animate(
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
);
