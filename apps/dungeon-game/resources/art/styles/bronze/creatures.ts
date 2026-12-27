/**
 * How the monsters of the Bronze Halls look, one file for each beside this one.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { BRONZE_SPECIES } from "~/app/services/game/styles/bronze/species";

import type { StyleCreature } from "../look";

/** The monsters by species. */
export const BRONZE_CREATURES = {} as const satisfies Record<
	(typeof BRONZE_SPECIES)[number],
	StyleCreature
>;
