/**
 * A door that opens from a line of light, throws its sparks and shuts again. One of the animations of the
 * magic of portals.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Point } from "../../creatures/figure";
import type { Animation } from "../effect";

import { ball } from "../../creatures/figure";
import { animate, around } from "../effect";

import type { Side } from "./side";

import { PORTAL } from "./colors";
import { DOOR } from "./draw-door";

/** A door that opens from a line of light, throws its sparks and shuts again. */
export function gate(size: number, side: Side): Animation {
	let [width, height] = [Math.ceil(46 * size), Math.ceil(48 * size)];
	let anchor: Point = [width / 2, height - 7];
	return animate(
		{ width, height, anchor, frames: 7, rate: 20, loops: false },
		PORTAL,
		(effect, frame) => {
			let open = [0.12, 0.6, 1, 0.9, 0.55, 0.22, 0][frame]!;
			let share = frame / 6;
			let tall = DOOR.tall * size * (0.8 + open * 0.2);
			let wide = DOOR.wide * size * open;
			let middle = -tall - 1;
			effect.mark(
				ball(0, 0, 13 * size * (0.3 + open * 0.7), 5 * size * (0.3 + open * 0.7), side.glow),
			);
			if (open > 0) {
				effect.draw(ball(0, middle, wide + 1, tall, side.shade));
				effect.mark(ball(0, middle, wide, tall - 1, side.light));
				effect.mark(ball(0, middle, Math.max(0.5, wide - 1.6), tall - 2.6, frame < 3 ? "w" : "n"));
			}
			for (let index = 0; index < 8; index++) {
				let [x, y] = around((index + 0.5) / 8, (6 + share * 15) * size, 1.15);
				let grown = 1.4 * (1.1 - share);
				effect.mark(ball(x, y + middle, grown, grown, index % 2 === 0 ? "w" : side.light));
			}
		},
	);
}
