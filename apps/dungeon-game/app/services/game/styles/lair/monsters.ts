/**
 * The monsters of the Wolf's Lair, each declared in a file of its own beside this one.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Monster } from "../monster";

import type { LAIR_SPECIES } from "./species";

/** What each monster of the style is. */
export const LAIR_MONSTERS = {} as const satisfies Record<(typeof LAIR_SPECIES)[number], Monster>;
