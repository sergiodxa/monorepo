/**
 * The wave that crosses the room: three arcs, one behind the other. One of the animations of the magic of
 * sound.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { animate } from "../effect";

import { SOUND } from "./colors";
import { wave } from "./wave";

/** The wave that crosses the room: three arcs, one behind the other. */
export const flight = animate(
	{ width: 40, height: 32, anchor: [26, 16], frames: 4, rate: 14, loops: true },
	SOUND,
	(effect, frame) => {
		let beat = (frame % 2) * 0.8;
		effect.mark(wave(-9 - beat, 5, 1.6, "g"), wave(-3 - beat, 8, 2.2, "h"));
		effect.draw(wave(7, 12.5 + beat, 4.4, "t"));
		effect.mark(wave(6.6, 11.4 + beat, 1.5, "w"), wave(3.6, 9.6 + beat, 1, "y"));
	},
);
