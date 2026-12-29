/**
 * The monsters of the Labyrinth, each declared in a file of its own beside this one.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Monster } from "../monster";

import type { LABYRINTH_SPECIES } from "./species";

import { BULL_DEVOTEE } from "./bull-devotee";
import { COMMON_MINOTAUR } from "./common-minotaur";
import { GARGOYLE } from "./gargoyle";
import { YOUNG_BULL } from "./young-bull";

/** What each monster of the style is. */
export const LABYRINTH_MONSTERS = {
	"young-bull": YOUNG_BULL,
	"bull-devotee": BULL_DEVOTEE,
	gargoyle: GARGOYLE,
	"common-minotaur": COMMON_MINOTAUR,
} as const satisfies Record<(typeof LABYRINTH_SPECIES)[number], Monster>;
