/**
 * How the monsters of the Labyrinth look, one file for each beside this one.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { LABYRINTH_SPECIES } from "~/app/services/game/styles/labyrinth/species";

import type { StyleCreature } from "../look";

import { BULL_DEVOTEE } from "./bull-devotee";
import { COMMON_MINOTAUR } from "./common-minotaur";
import { GARGOYLE } from "./gargoyle";
import { YOUNG_BULL } from "./young-bull";

/** The monsters by species. */
export const LABYRINTH_CREATURES = {
	"young-bull": YOUNG_BULL,
	"bull-devotee": BULL_DEVOTEE,
	gargoyle: GARGOYLE,
	"common-minotaur": COMMON_MINOTAUR,
} as const satisfies Record<(typeof LABYRINTH_SPECIES)[number], StyleCreature>;
