/**
 * How the monsters of the Sunken Temple look, one file for each beside this one.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { TEMPLE_SPECIES } from "~/app/services/game/styles/temple/species";

import type { StyleCreature } from "../look";

import { MOSAIC_GUARD } from "./mosaic-guard";
import { MUMMY } from "./mummy";
import { TIDE_PRIEST } from "./tide-priest";

/** The monsters by species. */
export const TEMPLE_CREATURES = {
	mummy: MUMMY,
	"mosaic-guard": MOSAIC_GUARD,
	"tide-priest": TIDE_PRIEST,
} as const satisfies Record<(typeof TEMPLE_SPECIES)[number], StyleCreature>;
