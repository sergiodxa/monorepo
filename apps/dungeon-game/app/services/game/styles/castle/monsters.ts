/**
 * The monsters that came with the Cursed Castle, each declared in a file of its own beside this one.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Monster } from "../monster";

import type { CASTLE_SPECIES } from "./species";

/** What each monster of the style is. */
export const CASTLE_MONSTERS = {} as const satisfies Record<
	(typeof CASTLE_SPECIES)[number],
	Monster
>;
