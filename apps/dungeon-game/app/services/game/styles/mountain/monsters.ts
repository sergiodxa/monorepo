/**
 * The monsters that came with the Oni Mountain, each declared in a file of its own beside this one.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Monster } from "../monster";

import type { MOUNTAIN_SPECIES } from "./species";

import { TROLL } from "./troll";

/** What each monster of the style is. */
export const MOUNTAIN_MONSTERS = {
	troll: TROLL,
} as const satisfies Record<(typeof MOUNTAIN_SPECIES)[number], Monster>;
