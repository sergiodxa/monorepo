/**
 * How the monsters of no stratum look, one file for each beside this one.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { WILD_SPECIES } from "~/app/services/game/styles/wild/species";

import type { StyleCreature } from "../look";

import { GEL_CUBE } from "./gel-cube";
import { MIMIC } from "./mimic";
import { WANDERING_EYE } from "./wandering-eye";

/** The monsters by species. */
export const WILD_CREATURES = {
	mimic: MIMIC,
	"wandering-eye": WANDERING_EYE,
	"gel-cube": GEL_CUBE,
} as const satisfies Record<(typeof WILD_SPECIES)[number], StyleCreature>;
