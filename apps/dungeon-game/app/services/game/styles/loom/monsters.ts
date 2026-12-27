/**
 * The monsters of the Loom, each declared in a file of its own beside this one.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Monster } from "../monster";

import type { LOOM_SPECIES } from "./species";

/** What each monster of the style is. */
export const LOOM_MONSTERS = {} as const satisfies Record<(typeof LOOM_SPECIES)[number], Monster>;
