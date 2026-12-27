/**
 * The monsters of the Labyrinth, each declared in a file of its own beside this one.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Monster } from "../monster";

import type { LABYRINTH_SPECIES } from "./species";

/** What each monster of the style is. */
export const LABYRINTH_MONSTERS = {} as const satisfies Record<
	(typeof LABYRINTH_SPECIES)[number],
	Monster
>;
