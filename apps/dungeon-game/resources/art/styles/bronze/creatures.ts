/**
 * How the monsters of the City of Bronze look, one file for each beside this one.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { BRONZE_SPECIES } from "~/app/services/game/styles/bronze/species";

import type { StyleCreature } from "../look";

import { AUTOMATON } from "./automaton";
import { BRONZE_HOUND } from "./bronze-hound";
import { BRONZE_OWL } from "./bronze-owl";

/** The monsters by species. */
export const BRONZE_CREATURES = {
	"bronze-hound": BRONZE_HOUND,
	automaton: AUTOMATON,
	"bronze-owl": BRONZE_OWL,
} as const satisfies Record<(typeof BRONZE_SPECIES)[number], StyleCreature>;
