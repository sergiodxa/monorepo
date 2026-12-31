/**
 * The ribs that rise around a slab of the catacombs, and the way they shake under the floor before they do.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { StyleEffects } from "../look";

import { ribs } from "./bone-slab-effects/ribs";
import { ribsComing } from "./bone-slab-effects/ribs-coming";

/** The effects. */
export const BONE_SLAB_EFFECTS: StyleEffects = {
	"catacombs/ribs-coming": ribsComing,
	"catacombs/ribs": ribs,
};
