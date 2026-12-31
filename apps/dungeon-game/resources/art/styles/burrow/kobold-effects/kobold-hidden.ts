/**
 * The eyes open for most of the time, blink, and sink behind the stone for a moment. One of the effects of the
 * Kobold.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Palette } from "../../../sprite";

import { ball, flat, limb } from "../../../creatures/figure";
import { animate } from "../../../spells/effect";

/** The colors of the stone, of the dark behind it and of the eyes. */
const STONE: Palette = {
	o: "#1d1626",
	a: "#a8a0ac",
	b: "#746c80",
	c: "#484258",
	s: "#54262e",
	S: "#1f4a54",
	m: "#7c9858",
	x: "#d8ff58",
	w: "#ffffff",
};

/** The eyes open for most of the time, blink, and sink behind the stone for a moment. */
export const koboldHidden = animate(
	{ width: 32, height: 28, anchor: [16, 22], frames: 16, rate: 6, loops: true },
	STONE,
	(effect, frame) => {
		let down = [0, 15].includes(frame) ? 2.4 : 0;
		let isShut = [4, 11].includes(frame);
		effect.mark(
			flat(
				[
					[-4, -11 + down],
					[-10, -17.4 + down],
					[-3, -18 + down],
					[1, -21 + down],
					[5, -18 + down],
					[12, -17.4 + down],
					[6, -11 + down],
				],
				"S",
			),
			ball(1, -12.4 + down, 7, 5.2, "s"),
		);
		if (!isShut)
			for (let side of [-1, 1])
				effect.mark(
					ball(1 + side * 2.8, -13.4 + down, 1.7, 1.3, "x"),
					ball(1 + side * 2.4, -13.8 + down, 0.6, 0.6, "w"),
				);
		effect.draw(
			ball(-7, -2.4, 5.4, 4.4, "abc"),
			ball(8, -2, 5, 3.8, "abc"),
			ball(0.6, -5, 9.6, 7, "abc"),
		);
		effect.mark(
			limb(
				[
					[-2, -8],
					[0, -5],
					[-1, -2.4],
				],
				0.4,
				0.4,
				"c",
			),
			ball(-5, -10, 2.4, 1, "m"),
			ball(7, -5, 1.6, 0.7, "m"),
		);
	},
);
