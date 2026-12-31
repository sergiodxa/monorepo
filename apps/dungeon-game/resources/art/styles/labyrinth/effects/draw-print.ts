/**
 * The two halves of a hoof that points up, with the marks its heel leaves behind, turned by some eighths of a
 * turn. One of the effects of the Labyrinth.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Animation } from "../../../spells/effect";
import type { Palette } from "../../../sprite";

import { ball, flat } from "../../../creatures/figure";
import { animate } from "../../../spells/effect";

/** The colors of a print: the edge pressed in the floor, and the light that is left in it. */
const PRINT: Palette = { o: "#1e2434", a: "#ffb85c", b: "#e07838" };

/** The two halves of a hoof that points up, with the marks its heel leaves behind, turned by some eighths of a turn. */
export function drawPrint(turn: number): Animation {
	let angle = (turn * Math.PI) / 4;
	let at = (x: number, y: number): readonly [number, number] => [
		x * Math.cos(angle) - y * Math.sin(angle),
		x * Math.sin(angle) + y * Math.cos(angle),
	];
	return animate(
		{ width: 18, height: 18, anchor: [9, 9], frames: 1, rate: 1, loops: true },
		PRINT,
		(effect) => {
			for (let side of [-1, 1])
				effect.mark(
					flat(
						[
							at(side * 0.8, -5),
							at(side * 2, -4.4),
							at(side * 3.6, -0.4),
							at(side * 3.2, 2.2),
							at(side * 0.9, 2.4),
						],
						side < 0 ? "a" : "b",
					),
					ball(...at(side * 2.4, 5.2), 1, 1, "b"),
				);
		},
	);
}
