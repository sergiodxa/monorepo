/**
 * A sword that stays in the floor, with its heat leaving it. One of the animations of the magic of the forge.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { ball } from "../../creatures/figure";
import { animate, patch, ring } from "../effect";

import { FORGE } from "./colors";
import { sword } from "./sword";

/** A sword that stays in the floor, with its heat leaving it. */
export const planted = animate(
	{ width: 34, height: 36, anchor: [17, 26], frames: 4, rate: 8, loops: true },
	FORGE,
	(effect, frame) => {
		effect.mark(ball(0, 0, 15, 9, "D"), ring(15, 1.2, "g", 0.6, 7, frame / 28));
		effect.mark(patch(4.6, "K", "K"));
		effect.draw(...sword([0, 0], 0.22, frame % 4 === 0));
		let glint = (frame / 4) * 12;
		effect.mark(ball(-0.8, -glint - 2, 0.8, 1.6, "w"));
	},
);
