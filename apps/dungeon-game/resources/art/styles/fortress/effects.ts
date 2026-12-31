/**
 * What the Orc Fortress shows besides its tiles: its braziers standing and toppled, the embers that fly out of them and the
 * fire they leave, the stone of the cyclops, and the stars around its head once its eye is shut.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { StyleEffects } from "../look";

import { COMMON_CYCLOPS_EFFECTS } from "./common-cyclops-effects";
import { brazier } from "./effects/brazier";
import { dizzy } from "./effects/dizzy";
import { drawFallen } from "./effects/draw-fallen";
import { ember } from "./effects/ember";
import { embers } from "./effects/embers";

/** The effects. */
export const FORTRESS_EFFECTS: StyleEffects = {
	...COMMON_CYCLOPS_EFFECTS,
	"fortress/brazier": brazier,
	"fortress/brazier-up": drawFallen("up"),
	"fortress/brazier-right": drawFallen("right"),
	"fortress/brazier-down": drawFallen("down"),
	"fortress/brazier-left": drawFallen("left"),
	"fortress/ember": ember,
	"fortress/embers": embers,
	"fortress/dizzy": dizzy,
};
