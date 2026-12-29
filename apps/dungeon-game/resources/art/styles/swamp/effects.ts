/**
 * What the detail of the Swamp and its monsters are drawn with, by name.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { StyleEffects } from "../look";

import { BUBBLE_EFFECTS } from "./bubble-effects";
import { SWAMP_MONSTER_EFFECTS } from "./monster-effects";

/** The effects. */
export const SWAMP_EFFECTS: StyleEffects = { ...BUBBLE_EFFECTS, ...SWAMP_MONSTER_EFFECTS };
