/**
 * What the detail of the Cursed Castle and its monsters are drawn with, by name.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { StyleEffects } from "../look";

import { CHANDELIER_EFFECTS } from "./chandelier-effects";
import { EMPTY_ARMOR_EFFECTS } from "./empty-armor-effects";
import { GLOOM_EFFECTS } from "./gloom-effects";
import { HEADLESS_RIDER_EFFECTS } from "./headless-rider-effects";

/** The effects. */
export const CASTLE_EFFECTS: StyleEffects = {
	...CHANDELIER_EFFECTS,
	...EMPTY_ARMOR_EFFECTS,
	...GLOOM_EFFECTS,
	...HEADLESS_RIDER_EFFECTS,
};
