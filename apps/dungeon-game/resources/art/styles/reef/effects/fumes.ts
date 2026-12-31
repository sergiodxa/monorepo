/**
 * Fumes that rise from a tile of a pool. One of the effects of the Reef.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Palette } from "../../../sprite";

import { ball } from "../../../creatures/figure";
import { animate, scatter } from "../../../spells/effect";

/** The colors of the fumes. */
const FUMES: Palette = { a: "#d0ff80a0", b: "#90e04870", w: "#f8ffc0d0" };

/** Fumes that rise from a tile of a pool. */
export const fumes = animate(
	{ width: 20, height: 26, anchor: [10, 22], frames: 8, rate: 6, loops: true },
	FUMES,
	(effect, frame) => {
		for (let index = 0; index < 4; index++) {
			let up = (frame / 8 + index / 4) % 1;
			let x = scatter(index, 9) * 12 - 6 + Math.sin(up * 6 + index) * 1.6;
			let size = 2.4 * (1 - up) + 0.4;
			effect.mark(ball(x, 1 - up * 18, size, size, up > 0.5 ? "b" : "a"));
			if (up < 0.3) effect.mark(ball(x - 0.6, 0.4 - up * 18, 0.8, 0.8, "w"));
		}
	},
);
