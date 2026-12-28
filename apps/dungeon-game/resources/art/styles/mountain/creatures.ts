/**
 * How the monsters of the Oni Mountain look, one file for each beside this one.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { MOUNTAIN_SPECIES } from "~/app/services/game/styles/mountain/species";

import type { StyleCreature } from "../look";

import { TROLL } from "./troll";

/** The monsters by species. */
export const MOUNTAIN_CREATURES = {
	troll: TROLL,
} as const satisfies Record<(typeof MOUNTAIN_SPECIES)[number], StyleCreature>;
