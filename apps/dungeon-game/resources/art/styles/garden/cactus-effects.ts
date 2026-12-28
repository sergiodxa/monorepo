/**
 * What the Cactus is before anybody comes near: one more plant of the forge, that only the warm air of the
 * place moves, so whoever looks twice can tell it from the stones.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Grid } from "../../sprite";
import type { StyleEffects } from "../look";

import { drawPlant, PLANT } from "./cactus";

/** Writes every key of a grid as four, so a drawing of a creature takes its size among the effects. */
function doubled(grid: Grid): Grid {
	return grid.flatMap((row) => {
		let wide = Array.from(row, (key) => key + key).join("");
		return [wide, wide];
	});
}

/** The effects of the Cactus. */
export const CACTUS_EFFECTS: StyleEffects = {
	/** The plant, by the middle of its foot. */
	"garden/cactus-hidden": {
		width: 56,
		height: 56,
		anchor: [28, 46],
		frames: 2,
		rate: 1,
		loops: true,
		draw: (frame) => ({ detail: 2, grid: doubled(drawPlant(frame).grid()), palette: PLANT }),
	},
};
