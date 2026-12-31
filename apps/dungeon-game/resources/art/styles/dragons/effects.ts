/**
 * What moves in the lair of the dragons: the breath that gathers over a vent, and the signs of the riddle of the Sphinx.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { StyleEffects } from "../look";

import { gather } from "./effects/gather";
import { signFalse } from "./effects/sign-false";
import { signTrue } from "./effects/sign-true";

/** The effects of the style. */
export const DRAGONS_EFFECTS: StyleEffects = {
	"dragons/gather": gather,
	"dragons/sign-false": signFalse,
	"dragons/sign-true": signTrue,
};
