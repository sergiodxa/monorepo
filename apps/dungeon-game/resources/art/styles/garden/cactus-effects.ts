/**
 * What the Cactus is before anybody comes near: one more plant of the forge, that only the warm air of the
 * place moves, so whoever looks twice can tell it from the stones.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { StyleEffects } from "../look";

import { dress, only } from "../../creatures/figure";
import { DETAIL } from "../../sprite";

import { drawPlant } from "./cactus";
import { PLANT } from "./cactus/colors";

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
		draw: (frame) => dress(drawPlant(frame).grid(), only(PLANT), [28, 46]).scale(DETAIL),
	},
};
