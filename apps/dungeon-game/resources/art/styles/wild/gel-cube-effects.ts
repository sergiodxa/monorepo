/**
 * What the Jelly Cube is while it waits: a helmet, a bone and a coin that float over the floor, with a glint now
 * and then where the light finds a corner of the jelly.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { StyleEffects } from "../look";

import { dress, only } from "../../creatures/figure";
import { DETAIL } from "../../sprite";

import { drawSwallowed, JELLY } from "./gel-cube";

/** How many frames it floats for, and the one the glint shows in. */
const FRAMES = 8;
const GLINT = 5;

/** The effects of the Jelly Cube. */
export const GEL_CUBE_EFFECTS: StyleEffects = {
	/** What it swallowed, by the middle of the foot of the jelly around it. */
	"wild/gel-cube-hidden": {
		width: 72,
		height: 64,
		anchor: [34, 48],
		frames: FRAMES,
		rate: 3,
		loops: true,
		draw: (frame) => {
			let floating = drawSwallowed(Math.floor(frame / 4), frame === GLINT);
			return dress(floating.grid(), only(JELLY), [34, 48]).scale(DETAIL);
		},
	},
};
