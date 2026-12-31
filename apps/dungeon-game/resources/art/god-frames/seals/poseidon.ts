/**
 * The seal of Poseidon, for the corners of the frame of a new level.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { sealOf } from "../seal";

/** Its sign, in a round seal. */
export const POSEIDON_SEAL = sealOf("round", [
	"b...bb...b",
	"b...bb...b",
	"bb..bb..bb",
	".b..bb..b.",
	".bbbbbbbb.",
	"....bb....",
	"....bb....",
	"...bbbb...",
	"....bb....",
	"....bb....",
]);
