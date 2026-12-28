/**
 * How the monsters of the Cursed Castle look, one file for each beside this one.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { CASTLE_SPECIES } from "~/app/services/game/styles/castle/species";

import type { StyleCreature } from "../look";

/** The monsters by species. */
export const CASTLE_CREATURES = {} as const satisfies Record<
	(typeof CASTLE_SPECIES)[number],
	StyleCreature
>;
