/**
 * The rows of a body several poses share: the shoulders of a body at rest, and the legs of one that fights.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Grid } from "../../sprite";

/** Collar, shoulders and sleeves from the front. */
export const FRONT_TOP: Grid = ["..oottoSSottoo..", ".obbobtootaobbo.", "obaaAobbaaoAaaAo"];

/** Collar, shoulders and sleeves from behind. */
export const BACK_TOP: Grid = ["..oobbTTTTbboo..", ".obbobbaaaaobbo.", "obaaAaaaaaaAaaAo"];

/** Legs planted wide, for an attack. */
export const WIDE_LEGS: Grid = ["..okkkoooookkko.", "..oKKKo...oKKKo.", "...ooo.....ooo.."];

/** The hem of the clothes and the legs planted wide, from the front and from behind. */
export const PLANTED: Grid = ["..oabaaAAaabo...", ...WIDE_LEGS];

/** Legs planted wide, from the side. */
export const SIDE_PLANTED: Grid = [
	"..oabaaAoabAo...",
	".okkoo...okkko..",
	".oKKo....oKKKo..",
	"..oo......oooo..",
];

/** Both arms at something held in front of the body, from behind. */
export const BACK_HEAVED: Grid = [
	...BACK_TOP,
	".oaAoaaaaaAoAAo.",
	"..ooggggggggoo..",
	"...oabaooabao...",
	...PLANTED,
];
