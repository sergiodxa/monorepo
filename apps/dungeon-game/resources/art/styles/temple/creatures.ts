/**
 * How the monsters of the Drowned Temple look, one file for each beside this one.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { TEMPLE_SPECIES } from "~/app/services/game/styles/temple/species";

import type { StyleCreature } from "../look";

/** The monsters by species. */
export const TEMPLE_CREATURES = {} as const satisfies Record<
	(typeof TEMPLE_SPECIES)[number],
	StyleCreature
>;
