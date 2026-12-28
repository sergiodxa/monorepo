/**
 * How the monsters of the Orc Fortress look, one file for each beside this one.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { FORTRESS_SPECIES } from "~/app/services/game/styles/fortress/species";

import type { StyleCreature } from "../look";

import { ORC } from "./orc";

/** The monsters by species. */
export const FORTRESS_CREATURES = {
	orc: ORC,
} as const satisfies Record<(typeof FORTRESS_SPECIES)[number], StyleCreature>;
