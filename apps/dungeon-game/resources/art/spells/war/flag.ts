/**
 * A banner in the floor, which waves. One of the animations of the magic of war.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { animate, patch } from "../effect";

import { WAR } from "./colors";
import { planted } from "./planted";

/** A banner in the floor, which waves. */
export const flag = animate(
	{ width: 40, height: 62, anchor: [20, 56], frames: 6, rate: 7, loops: true },
	WAR,
	(effect, frame) => {
		effect.mark(patch(4.4, "K", "K"));
		for (let part of planted(Math.sin((frame / 6) * Math.PI * 2) * 2.4)) effect.draw(...part);
	},
);
