/**
 * The monsters that came with the Temple of Serpents, each declared in a file of its own beside this one.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Monster } from "../monster";

import type { SERPENTS_SPECIES } from "./species";

/** What each monster of the style is. */
export const SERPENTS_MONSTERS = {} as const satisfies Record<
	(typeof SERPENTS_SPECIES)[number],
	Monster
>;
