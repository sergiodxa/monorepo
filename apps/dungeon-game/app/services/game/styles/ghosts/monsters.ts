/**
 * The numbers of the ghosts, one file for each beside this one.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Monster } from "../monster";

import type { GHOSTS_SPECIES } from "./species";

import { CASTAWAY } from "./castaway";
import { CINDER_GHOST } from "./cinder-ghost";
import { GHOST_KNIGHT } from "./ghost-knight";

/** What each monster is. */
export const GHOSTS_MONSTERS = {
	castaway: CASTAWAY,
	"cinder-ghost": CINDER_GHOST,
	"ghost-knight": GHOST_KNIGHT,
} as const satisfies Record<(typeof GHOSTS_SPECIES)[number], Monster>;
