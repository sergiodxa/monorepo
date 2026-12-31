/**
 * The glints of a hard skin, which go around the body one plate at a time. One of the animations of the magic
 * of the body.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { animate } from "../effect";

import { BODY } from "./colors";
import { PLATES, plate } from "./plate";

/** The glints of a hard skin, which go around the body one plate at a time. */
export const plates = animate(
	{ width: 40, height: 44, anchor: [20, 34], frames: 14, rate: 10, loops: true },
	BODY,
	(effect, frame) => {
		for (let [index, at] of PLATES.entries()) {
			let age = (frame / 2 - index + PLATES.length) % PLATES.length;
			if (age > 2) continue;
			let size = 3.8 - age * 0.7;
			effect.mark(plate(at, size, age < 1 ? "r" : "g"), plate(at, size - 1, age < 1 ? "s" : "D"));
		}
	},
);
