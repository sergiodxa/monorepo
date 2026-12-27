/**
 * How the monsters of the Reef look, one file for each beside this one.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { REEF_SPECIES } from "~/app/services/game/styles/reef/species";

import type { StyleCreature } from "../look";

/** The monsters by species. */
export const REEF_CREATURES = {} as const satisfies Record<
	(typeof REEF_SPECIES)[number],
	StyleCreature
>;
