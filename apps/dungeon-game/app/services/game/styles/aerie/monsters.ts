/**
 * The monsters that came with the Harpies' Nest, each declared in a file of its own beside this one.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Monster } from "../monster";

import type { AERIE_SPECIES } from "./species";

/** What each monster of the style is. */
export const AERIE_MONSTERS = {} as const satisfies Record<(typeof AERIE_SPECIES)[number], Monster>;
