/**
 * What the monsters of no stratum hide behind, throw and leave on the floor, by name.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { StyleEffects } from "../look";

import { GEL_CUBE_EFFECTS } from "./gel-cube-effects";
import { MIMIC_EFFECTS } from "./mimic-effects";

/** The effects. */
export const WILD_EFFECTS: StyleEffects = { ...MIMIC_EFFECTS, ...GEL_CUBE_EFFECTS };
