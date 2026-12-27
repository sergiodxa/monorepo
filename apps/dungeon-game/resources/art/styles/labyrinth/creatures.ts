/**
 * How the monsters of the Buried Labyrinth look, one file for each beside this one.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { LABYRINTH_SPECIES } from "~/app/services/game/styles/labyrinth/species";

import type { StyleCreature } from "../look";

/** The monsters by species. */
export const LABYRINTH_CREATURES = {} as const satisfies Record<
	(typeof LABYRINTH_SPECIES)[number],
	StyleCreature
>;
