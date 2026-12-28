/**
 * The monsters of the Abandoned Mine, each declared in a file of its own beside this one.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Monster } from "../monster";

import type { MINE_SPECIES } from "./species";

import { GHOST_MINER } from "./ghost-miner";
import { MUKI } from "./muki";
import { ROCK_WORM } from "./rock-worm";

/** What each monster of the style is. */
export const MINE_MONSTERS = {
	"rock-worm": ROCK_WORM,
	muki: MUKI,
	"ghost-miner": GHOST_MINER,
} as const satisfies Record<(typeof MINE_SPECIES)[number], Monster>;
