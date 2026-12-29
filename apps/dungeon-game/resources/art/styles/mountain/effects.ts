/**
 * What the detail of the Oni Mountain and its monsters are drawn with, by name.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { StyleEffects } from "../look";

import { GHOST_FLAME_EFFECTS } from "./ghost-flame-effects";
import { WAR_DRUM_EFFECTS } from "./war-drum-effects";

/** The effects. */
export const MOUNTAIN_EFFECTS: StyleEffects = {
	...GHOST_FLAME_EFFECTS,
	...WAR_DRUM_EFFECTS,
};
