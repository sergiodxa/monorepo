/**
 * How the golems besides the one of stone look, one file for each beside this one.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { GOLEMS_SPECIES } from "~/app/services/game/styles/golems/species";

import type { StyleCreature } from "../look";

import { CRYSTAL_GOLEM } from "./crystal-golem";
import { IRON_GOLEM } from "./iron-golem";
import { MUD_GOLEM } from "./mud-golem";

/** The monsters by species. */
export const GOLEMS_CREATURES = {
	"mud-golem": MUD_GOLEM,
	"iron-golem": IRON_GOLEM,
	"crystal-golem": CRYSTAL_GOLEM,
} as const satisfies Record<(typeof GOLEMS_SPECIES)[number], StyleCreature>;
