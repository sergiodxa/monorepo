/**
 * The numbers of the golems, one file for each beside this one.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Monster } from "../monster";

import type { GOLEMS_SPECIES } from "./species";

import { CRYSTAL_GOLEM } from "./crystal-golem";
import { IRON_GOLEM } from "./iron-golem";
import { MUD_GOLEM } from "./mud-golem";

/** What each monster is. */
export const GOLEMS_MONSTERS = {
	"mud-golem": MUD_GOLEM,
	"iron-golem": IRON_GOLEM,
	"crystal-golem": CRYSTAL_GOLEM,
} as const satisfies Record<(typeof GOLEMS_SPECIES)[number], Monster>;
