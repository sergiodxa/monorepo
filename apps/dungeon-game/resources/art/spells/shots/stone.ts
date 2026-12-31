/**
 * A stone that turns as it flies. One of the shots of foes.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Palette } from "../../sprite";

import { ball, flat, limb } from "../../creatures/figure";
import { animate, around } from "../effect";

import { FLIGHT } from "./flight";

/** The colors of stone, and of the dust it raises. */
export const STONE: Palette = {
	o: "#241c28",
	a: "#b8a898",
	b: "#807068",
	c: "#504448",
	w: "#ece0d0",
	d: "#b8a89890",
	D: "#80706860",
};

/** A stone that turns as it flies. */
export const stone = animate(FLIGHT, STONE, (effect, frame) => {
	let corners = [5.4, 4.4, 5.6, 4.6, 5.2, 4.2, 5.6].map((far, index) =>
		around((index + frame * 1.75) / 7, far),
	);
	effect.draw(flat(corners, "b"));
	effect.mark(ball(-1, -1.4, 3, 2.4, "a"), ball(1.6, 2.4, 2.4, 1.5, "c"));
	let [x, y] = around(frame / 4, 2.4);
	effect.mark(
		limb(
			[
				[x - 1.4, y],
				[x + 1, y + 1],
			],
			0.4,
			0.4,
			"o",
		),
	);
});
