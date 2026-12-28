/**
 * How the monsters of the caves look, one file for each beside this one.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { CAVES_SPECIES } from "~/app/services/game/styles/caves/species";

import type { StyleCreature } from "../look";

import { GOBLIN_MAGE } from "./goblin-mage";

/** The monsters by species. */
export const CAVES_CREATURES = {
	"goblin-mage": GOBLIN_MAGE,
} as const satisfies Record<(typeof CAVES_SPECIES)[number], StyleCreature>;
