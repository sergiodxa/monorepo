/**
 * A ball of web that drags its threads. One of the shots of foes.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Palette } from "../../sprite";

import { ball, limb } from "../../creatures/figure";
import { animate, around } from "../effect";

import { FLIGHT } from "./flight";

/** The colors of silk. */
export const SILK: Palette = {
	o: "#5c5878",
	w: "#ffffff",
	s: "#d8dcf0",
	S: "#a0a4c8",
	d: "#e8ecff70",
};

/** A ball of web that drags its threads. */
export const web = animate(FLIGHT, SILK, (effect, frame) => {
	for (let side of [-1, 0, 1]) {
		let wave = Math.sin((frame / 4) * Math.PI * 2 + side) * 1.4;
		effect.mark(
			limb(
				[
					[-3, side * 2.4],
					[-9, side * 3 + wave],
					[-14, side * 2 - wave],
				],
				0.6,
				0.4,
				"s",
			),
		);
	}
	effect.draw(ball(0, 0, 4.4, 4.2, "wsS"));
	for (let turn of [0.1, 0.43, 0.77]) {
		let [x, y] = around(turn + frame / 4, 3.4);
		effect.mark(
			limb(
				[
					[-x, -y],
					[x, y],
				],
				0.4,
				0.4,
				"S",
			),
		);
	}
});
