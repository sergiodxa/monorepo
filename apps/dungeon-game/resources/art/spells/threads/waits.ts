/**
 * A net that waits on the floor, with a light that goes along its threads. One of the animations of the magic
 * of threads.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Animation } from "../effect";

import { animate } from "../effect";

import { THREAD } from "./colors";
import { drawNet } from "./draw-net";

/** A net that waits on the floor, with a light that goes along its threads. */
export function waits(radius: number): Animation {
	let size = Math.ceil(radius * 2 + 6);
	return animate(
		{ width: size, height: size, anchor: [size / 2, size / 2], frames: 8, rate: 7, loops: true },
		THREAD,
		(effect, frame) => drawNet(effect, radius, 0.5, frame),
	);
}
