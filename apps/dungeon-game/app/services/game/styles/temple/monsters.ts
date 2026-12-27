/**
 * The monsters of the Sunken Temple, each declared in a file of its own beside this one.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Monster } from "../monster";

import type { TEMPLE_SPECIES } from "./species";

import { MOSAIC_GUARD } from "./mosaic-guard";
import { MUMMY } from "./mummy";
import { TIDE_PRIEST } from "./tide-priest";

/** What each monster of the style is. */
export const TEMPLE_MONSTERS = {
	mummy: MUMMY,
	"mosaic-guard": MOSAIC_GUARD,
	"tide-priest": TIDE_PRIEST,
} as const satisfies Record<(typeof TEMPLE_SPECIES)[number], Monster>;
