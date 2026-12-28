/**
 * What the detail of the Catacombs and its monsters are drawn with, by name.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { StyleEffects } from "../look";

import { BONE_SLAB_EFFECTS } from "./bone-slab-effects";
import { CRAWLING_HAND_EFFECTS } from "./crawling-hand-effects";
import { SKELETON_MAGE_EFFECTS } from "./skeleton-mage-effects";

/** The effects. */
export const CATACOMBS_EFFECTS: StyleEffects = {
	...BONE_SLAB_EFFECTS,
	...SKELETON_MAGE_EFFECTS,
	...CRAWLING_HAND_EFFECTS,
};
