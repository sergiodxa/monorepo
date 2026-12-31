/**
 * A prick where the point of a portal goes through somebody: a star of four, and a ring that opens. One of the
 * animations of the magic of portals.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Animation } from "../effect";

import { ball, limb } from "../../creatures/figure";
import { animate, around, ring } from "../effect";

import { PORTAL } from "./colors";

/** A prick where the point of a portal goes through somebody: a star of four, and a ring that opens. */
export function prick(size: number): Animation {
	let side = size * 2 + 8;
	return animate(
		{ width: side, height: side, anchor: [side / 2, side / 2], frames: 5, rate: 19, loops: false },
		PORTAL,
		(effect, frame) => {
			let share = frame / 4;
			let long = size * (0.6 + share * 0.4);
			for (let index = 0; index < 4; index++) {
				let turn = index / 4 + 0.06;
				let from = around(turn, long * share * 0.8);
				effect.draw(limb([from, around(turn, long)], 1.7 * (1.1 - share), 0.3, "wb"));
			}
			if (frame < 2) effect.mark(ball(0, 0, 3.6 - frame, 3.6 - frame, "w"));
			effect.mark(ring(size * (0.3 + share * 0.6), 1.2 * (1.1 - share), tintOf(frame)));
		},
	);
}

/** The color of the ring of a prick, which starts blue and ends orange. */
function tintOf(frame: number): string {
	return frame < 3 ? "b" : "Y";
}
