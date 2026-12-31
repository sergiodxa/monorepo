/**
 * What the Gate of Demons shows besides its tiles: the column of fire of a glyph, and the flames of the ring a greater
 * demon opens.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { StyleEffects } from "../look";

import { column } from "./effects/column";
import { ring } from "./effects/ring";

/** The effects. */
export const GATE_EFFECTS: StyleEffects = {
	"gate/column": column,
	"gate/ring": ring,
};
