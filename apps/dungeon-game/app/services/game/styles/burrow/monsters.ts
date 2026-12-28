/**
 * The monsters that came with the Burrow, each declared in a file of its own beside this one.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Monster } from "../monster";

import type { BURROW_SPECIES } from "./species";

import { GIANT_RAT } from "./giant-rat";
import { KOBOLD } from "./kobold";
import { RAT } from "./rat";

/** What each monster of the style is. */
export const BURROW_MONSTERS = {
	rat: RAT,
	"giant-rat": GIANT_RAT,
	kobold: KOBOLD,
} as const satisfies Record<(typeof BURROW_SPECIES)[number], Monster>;
