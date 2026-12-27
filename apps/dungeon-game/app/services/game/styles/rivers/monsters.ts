/**
 * The monsters of the Rivers of Lava, each declared in a file of its own beside this one.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Monster } from "../monster";

import type { RIVERS_SPECIES } from "./species";

/** What each monster of the style is. */
export const RIVERS_MONSTERS = {} as const satisfies Record<
	(typeof RIVERS_SPECIES)[number],
	Monster
>;
