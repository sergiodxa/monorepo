/**
 * What the Jelly Cube is while it waits: a helmet, a bone and a coin that float over the floor, with a glint now
 * and then where the light finds a corner of the jelly.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Grid } from "../../sprite";
import type { StyleEffects } from "../look";

import { drawSwallowed, JELLY } from "./gel-cube";

/** How many frames it floats for, and the one the glint shows in. */
const FRAMES = 8;
const GLINT = 5;

/** Writes every key of a grid as four, so a drawing of a creature takes its size among the effects. */
function doubled(grid: Grid): Grid {
	return grid.flatMap((row) => {
		let wide = Array.from(row, (key) => key + key).join("");
		return [wide, wide];
	});
}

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
		draw: (frame) => ({
			detail: 2,
			grid: doubled(drawSwallowed(Math.floor(frame / 4), frame === GLINT).grid()),
			palette: JELLY,
		}),
	},
};
