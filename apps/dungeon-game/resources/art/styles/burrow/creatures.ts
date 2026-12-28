/**
 * How the monsters of the Burrow look, one file for each beside this one.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { BURROW_SPECIES } from "~/app/services/game/styles/burrow/species";

import type { StyleCreature } from "../look";

import { GIANT_RAT } from "./giant-rat";
import { KOBOLD } from "./kobold";
import { RAT } from "./rat";

/** The monsters by species. */
export const BURROW_CREATURES = {
	rat: RAT,
	"giant-rat": GIANT_RAT,
	kobold: KOBOLD,
} as const satisfies Record<(typeof BURROW_SPECIES)[number], StyleCreature>;
