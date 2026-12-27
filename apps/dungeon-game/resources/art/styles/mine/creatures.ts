/**
 * How the monsters of the mine look, one file for each beside this one.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { MINE_SPECIES } from "~/app/services/game/styles/mine/species";

import type { StyleCreature } from "../look";

import { GHOST_MINER } from "./ghost-miner";
import { MUKI } from "./muki";
import { ROCK_WORM } from "./rock-worm";

/** The monsters by species. */
export const MINE_CREATURES = {
	"rock-worm": ROCK_WORM,
	muki: MUKI,
	"ghost-miner": GHOST_MINER,
} as const satisfies Record<(typeof MINE_SPECIES)[number], StyleCreature>;
