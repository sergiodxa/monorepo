/**
 * The monsters of the Abandoned Mine, each declared in a file of its own beside this one.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Monster } from "../monster";

import type { MINE_SPECIES } from "./species";

/** What each monster of the style is. */
export const MINE_MONSTERS = {} as const satisfies Record<(typeof MINE_SPECIES)[number], Monster>;
