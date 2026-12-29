/**
 * How the ghosts look, one file for each beside this one.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { GHOSTS_SPECIES } from "~/app/services/game/styles/ghosts/species";

import type { StyleCreature } from "../look";

import { CASTAWAY } from "./castaway";
import { CINDER_GHOST } from "./cinder-ghost";
import { GHOST_KNIGHT } from "./ghost-knight";

/** The monsters by species. */
export const GHOSTS_CREATURES = {
	castaway: CASTAWAY,
	"cinder-ghost": CINDER_GHOST,
	"ghost-knight": GHOST_KNIGHT,
} as const satisfies Record<(typeof GHOSTS_SPECIES)[number], StyleCreature>;
