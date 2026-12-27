/**
 * The monsters of the Sunken Temple, each declared in a file of its own beside this one.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Monster } from "../monster";

import type { TEMPLE_SPECIES } from "./species";

/** What each monster of the style is. */
export const TEMPLE_MONSTERS = {} as const satisfies Record<
	(typeof TEMPLE_SPECIES)[number],
	Monster
>;
