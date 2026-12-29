/**
 * How the monsters of the Harpies' Nest look, one file for each beside this one.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { AERIE_SPECIES } from "~/app/services/game/styles/aerie/species";

import type { StyleCreature } from "../look";

import { FEATHERED_BEAR } from "./feathered-bear";
import { GRIFFIN } from "./griffin";
import { HARPY } from "./harpy";

/** The monsters by species. */
export const AERIE_CREATURES = {
	harpy: HARPY,
	griffin: GRIFFIN,
	"feathered-bear": FEATHERED_BEAR,
} as const satisfies Record<(typeof AERIE_SPECIES)[number], StyleCreature>;
