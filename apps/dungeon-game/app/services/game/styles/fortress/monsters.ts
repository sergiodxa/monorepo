/**
 * The monsters that came with the Orc Fortress, each declared in a file of its own beside this one.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Monster } from "../monster";

import type { FORTRESS_SPECIES } from "./species";

import { ORC } from "./orc";

/** What each monster of the style is. */
export const FORTRESS_MONSTERS = {
	orc: ORC,
} as const satisfies Record<(typeof FORTRESS_SPECIES)[number], Monster>;
