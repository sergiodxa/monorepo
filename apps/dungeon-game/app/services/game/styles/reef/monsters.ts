/**
 * The monsters of the Hydra's Nest, each declared in a file of its own beside this one.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Monster } from "../monster";

import type { REEF_SPECIES } from "./species";

import { COMMON_HYDRA } from "./common-hydra";
import { HYDRA_SPAWN } from "./hydra-spawn";
import { PUFFER } from "./puffer";
import { TRITON } from "./triton";

/** What each monster of the style is. */
export const REEF_MONSTERS = {
	"hydra-spawn": HYDRA_SPAWN,
	puffer: PUFFER,
	triton: TRITON,
	"common-hydra": COMMON_HYDRA,
} as const satisfies Record<(typeof REEF_SPECIES)[number], Monster>;
