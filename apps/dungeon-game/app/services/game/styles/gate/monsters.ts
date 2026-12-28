/**
 * The monsters that came with the Gate of Demons, each declared in a file of its own beside this one.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Monster } from "../monster";

import type { GATE_SPECIES } from "./species";

/** What each monster of the style is. */
export const GATE_MONSTERS = {} as const satisfies Record<(typeof GATE_SPECIES)[number], Monster>;
