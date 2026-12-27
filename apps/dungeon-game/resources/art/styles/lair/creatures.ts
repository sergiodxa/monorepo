/**
 * How the monsters of the Lair look, one file for each beside this one.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { LAIR_SPECIES } from "~/app/services/game/styles/lair/species";

import type { StyleCreature } from "../look";

import { BERSERKER } from "./berserker";
import { ICE_GIANT } from "./ice-giant";
import { RAVEN } from "./raven";

/** The monsters by species. */
export const LAIR_CREATURES = {
	berserker: BERSERKER,
	"ice-giant": ICE_GIANT,
	raven: RAVEN,
} as const satisfies Record<(typeof LAIR_SPECIES)[number], StyleCreature>;
