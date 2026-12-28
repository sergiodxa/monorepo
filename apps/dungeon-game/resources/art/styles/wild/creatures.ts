/**
 * How the monsters of no stratum look, one file for each beside this one.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { WILD_SPECIES } from "~/app/services/game/styles/wild/species";

import type { StyleCreature } from "../look";

import { MIMIC } from "./mimic";

/** The monsters by species. */
export const WILD_CREATURES = {
	mimic: MIMIC,
} as const satisfies Record<(typeof WILD_SPECIES)[number], StyleCreature>;
