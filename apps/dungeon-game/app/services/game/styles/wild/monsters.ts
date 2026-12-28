/**
 * The monsters of no stratum, each declared in a file of its own beside this one.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Monster } from "../monster";

import type { WILD_SPECIES } from "./species";

import { MIMIC } from "./mimic";

/** What each monster is. */
export const WILD_MONSTERS = {
	mimic: MIMIC,
} as const satisfies Record<(typeof WILD_SPECIES)[number], Monster>;
