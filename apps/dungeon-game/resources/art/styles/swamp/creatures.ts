/**
 * How the monsters of the Swamp look, one file for each beside this one.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { SWAMP_SPECIES } from "~/app/services/game/styles/swamp/species";

import type { StyleCreature } from "../look";

/** The monsters by species. */
export const SWAMP_CREATURES = {} as const satisfies Record<
	(typeof SWAMP_SPECIES)[number],
	StyleCreature
>;
