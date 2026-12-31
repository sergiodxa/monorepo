/**
 * What the Harpies' Nest and its monsters are drawn with: the feather a harpy throws and the wind of the lanes and
 * of the wings of a griffin.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { StyleEffects } from "../look";

import { feather } from "./effects/feather";
import { wind } from "./effects/wind";

/** The effects. */
export const AERIE_EFFECTS: StyleEffects = {
	"aerie/feather": feather,
	"aerie/wind": wind,
};
