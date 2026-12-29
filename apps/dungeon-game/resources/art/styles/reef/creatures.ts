/**
 * How the monsters of the nest of the Hydra look, one file for each beside this one.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { REEF_SPECIES } from "~/app/services/game/styles/reef/species";

import type { StyleCreature } from "../look";

import { COMMON_HYDRA } from "./common-hydra";
import { HYDRA_SPAWN } from "./hydra-spawn";
import { PUFFER } from "./puffer";
import { TRITON } from "./triton";

/** The monsters by species. */
export const REEF_CREATURES = {
	"hydra-spawn": HYDRA_SPAWN,
	puffer: PUFFER,
	triton: TRITON,
	"common-hydra": COMMON_HYDRA,
} as const satisfies Record<(typeof REEF_SPECIES)[number], StyleCreature>;
