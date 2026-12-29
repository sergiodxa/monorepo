/**
 * How the monsters of the Temple of Serpents look, one file for each beside this one.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { SERPENTS_SPECIES } from "~/app/services/game/styles/serpents/species";

import type { StyleCreature } from "../look";

import { BASILISK } from "./basilisk";
import { GORGON } from "./gorgon";
import { LAMIA } from "./lamia";

/** The monsters by species. */
export const SERPENTS_CREATURES = {
	lamia: LAMIA,
	basilisk: BASILISK,
	gorgon: GORGON,
} as const satisfies Record<(typeof SERPENTS_SPECIES)[number], StyleCreature>;
