/**
 * The monsters that came with the Swamp, each declared in a file of its own beside this one.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Monster } from "../monster";

import type { SWAMP_SPECIES } from "./species";

/** What each monster of the style is. */
export const SWAMP_MONSTERS = {} as const satisfies Record<(typeof SWAMP_SPECIES)[number], Monster>;
