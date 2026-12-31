/**
 * The rows of a head several haircuts end with: what they leave in sight of the face from the front, the chin from
 * the side and the neck from behind.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Grid } from "../sprite";

/** The face under short hair, whose ears show. */
export const EARED_FACE: Grid = [
	"oSsswossssowssSo",
	".osssessssessso.",
	"..oSssssssssSo..",
	"...ooSssssSoo...",
];

/** The face under hair that covers the ears. */
export const FRONT_FACE: Grid = [
	".ooswossssowsoo.",
	".osssessssessso.",
	"..oSssssssssSo..",
	"...ooSssssSoo...",
];

/** The chin from the side, the same under any hair that leaves it bare. */
export const SIDE_CHIN: Grid = ["...oooSsssssSo..", ".....ooSsssoo..."];

/** The neck from behind. */
export const BACK_NAPE: Grid = ["..oSooHHHHooSo..", "...oooooooooo..."];
