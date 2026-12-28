/**
 * The monsters of the caves, each declared in a file of its own beside this one.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Monster } from "../monster";

import type { CAVES_SPECIES } from "./species";

import { GOBLIN_MAGE } from "./goblin-mage";

/** What each monster is. */
export const CAVES_MONSTERS = {
	"goblin-mage": GOBLIN_MAGE,
} as const satisfies Record<(typeof CAVES_SPECIES)[number], Monster>;
