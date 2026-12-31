/**
 * What gives the Kobold away and what it leaves behind: two eyes that shine over a stone of the cave, and the loop of
 * rope it lays on the floor.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { StyleEffects } from "../look";

import { koboldHidden } from "./kobold-effects/kobold-hidden";
import { koboldSnare } from "./kobold-effects/kobold-snare";

/** The effects of the Kobold. */
export const KOBOLD_EFFECTS: StyleEffects = {
	"burrow/kobold-hidden": koboldHidden,
	"burrow/kobold-snare": koboldSnare,
};
