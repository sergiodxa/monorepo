/**
 * How the monsters of the Marsh look, one file for each beside this one.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { MARSH_SPECIES } from "~/app/services/game/styles/marsh/species";

import type { StyleCreature } from "../look";

import { BURST_CAP } from "./burst-cap";
import { MARSH_WITCH } from "./marsh-witch";
import { TOAD } from "./toad";

/** The monsters by species. */
export const MARSH_CREATURES = {
	"burst-cap": BURST_CAP,
	toad: TOAD,
	"marsh-witch": MARSH_WITCH,
} as const satisfies Record<(typeof MARSH_SPECIES)[number], StyleCreature>;
