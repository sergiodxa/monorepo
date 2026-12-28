/**
 * The monsters of no stratum, each declared in a file of its own beside this one.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Monster } from "../monster";

import type { WILD_SPECIES } from "./species";

import { GEL_CUBE } from "./gel-cube";
import { MIMIC } from "./mimic";
import { WANDERING_EYE } from "./wandering-eye";

/** What each monster is. */
export const WILD_MONSTERS = {
	mimic: MIMIC,
	"wandering-eye": WANDERING_EYE,
	"gel-cube": GEL_CUBE,
} as const satisfies Record<(typeof WILD_SPECIES)[number], Monster>;
