/**
 * How the monsters of the Wild Garden look, one file for each beside this one.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { GARDEN_SPECIES } from "~/app/services/game/styles/garden/species";

import type { StyleCreature } from "../look";

/** The monsters by species. */
export const GARDEN_CREATURES = {} as const satisfies Record<
	(typeof GARDEN_SPECIES)[number],
	StyleCreature
>;
