/**
 * Two rows of fangs that close on the place. One of the marks a blow leaves on the floor.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Palette } from "../../sprite";

import { ball, flat } from "../../creatures/figure";
import { animate, ring } from "../effect";

import { BLOW } from "./blow";
import { BLOW_RADIUS } from "./blow-radius";

/** The colors of a bite out of the dark. */
const FANGS: Palette = {
	o: "#1d1626",
	w: "#ffffff",
	s: "#d8d0e8",
	r: "#e84858",
	d: "#40102890",
	D: "#40102850",
};

/** Two rows of fangs that close on the place. */
export const bite = animate(BLOW, FANGS, (effect, frame) => {
	let open = [11, 5, 0, 0, 0][frame]!;
	effect.mark(ball(0, 0, BLOW_RADIUS * 0.85, BLOW_RADIUS * 0.7, frame < 3 ? "d" : "D"));
	if (frame > 2) {
		effect.mark(ring(BLOW_RADIUS * (0.7 + frame * 0.06), 1, "s", 1));
		return;
	}
	for (let side of [-1, 1]) {
		let line = side * open;
		let teeth = [-12, -6, 0, 6, 12].map((x) =>
			flat(
				[
					[x - 3.2, line + side * 6],
					[x + 3.2, line + side * 6],
					[x + side, line - side * 3],
				],
				"w",
			),
		);
		effect.draw(...teeth);
	}
});
