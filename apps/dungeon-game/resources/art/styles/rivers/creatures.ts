/**
 * How the monsters of the Rivers of Lava look, one file for each beside this one.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { RIVERS_SPECIES } from "~/app/services/game/styles/rivers/species";

import type { StyleCreature } from "../look";

import { ASH_BIRD } from "./ash-bird";
import { LAVA_SNAKE } from "./lava-snake";
import { MAGMA_SNAIL } from "./magma-snail";

/** The monsters by species. */
export const RIVERS_CREATURES = {
	"magma-snail": MAGMA_SNAIL,
	"ash-bird": ASH_BIRD,
	"lava-snake": LAVA_SNAKE,
} as const satisfies Record<(typeof RIVERS_SPECIES)[number], StyleCreature>;
