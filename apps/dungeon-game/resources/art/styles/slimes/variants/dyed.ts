/**
 * The colors of a variant, whose rare one is of a color no common slime has. Shared by the variants of the
 * slime.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Palette } from "../../../sprite";
import type { Variant } from "../slime";

import { coatsOf } from "../../../creatures/creature";

/** The colors of a variant, whose rare one is of a color no common slime has. */
export function dyed(own: Palette, rare: Palette): Variant["palettes"] {
	return coatsOf(own, { rare: { ...own, ...rare } });
}
