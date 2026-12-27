/**
 * The monsters of the Rivers of Lava, each declared in a file of its own beside this one.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Monster } from "../monster";

import type { RIVERS_SPECIES } from "./species";

import { ASH_BIRD } from "./ash-bird";
import { LAVA_SNAKE } from "./lava-snake";
import { MAGMA_SNAIL } from "./magma-snail";

/** What each monster of the style is. */
export const RIVERS_MONSTERS = {
	"magma-snail": MAGMA_SNAIL,
	"ash-bird": ASH_BIRD,
	"lava-snake": LAVA_SNAKE,
} as const satisfies Record<(typeof RIVERS_SPECIES)[number], Monster>;
