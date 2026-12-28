/**
 * What the monsters of the caves hide behind, throw and leave on the floor, by name.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { StyleEffects } from "../look";

import { KOBOLD_EFFECTS } from "./kobold-effects";
import { SKELETON_MAGE_EFFECTS } from "./skeleton-mage-effects";

/** The effects. */
export const CAVES_EFFECTS: StyleEffects = { ...KOBOLD_EFFECTS, ...SKELETON_MAGE_EFFECTS };
