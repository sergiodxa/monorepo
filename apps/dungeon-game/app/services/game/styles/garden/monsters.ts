/**
 * The monsters that came with the Wild Garden, each declared in a file of its own beside this one.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Monster } from "../monster";

import type { GARDEN_SPECIES } from "./species";

/** What each monster of the style is. */
export const GARDEN_MONSTERS = {} as const satisfies Record<
	(typeof GARDEN_SPECIES)[number],
	Monster
>;
