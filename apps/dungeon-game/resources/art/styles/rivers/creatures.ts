/**
 * How the monsters of the Rivers of Fire look, one file for each beside this one.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { RIVERS_SPECIES } from "~/app/services/game/styles/rivers/species";

import type { StyleCreature } from "../look";

/** The monsters by species. */
export const RIVERS_CREATURES = {} as const satisfies Record<
	(typeof RIVERS_SPECIES)[number],
	StyleCreature
>;
