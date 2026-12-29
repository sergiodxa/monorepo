/**
 * How the skeletons, goblins and orcs with a trade look, one file for each beside this one.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { TRADES_SPECIES } from "~/app/services/game/styles/trades/species";

import type { StyleCreature } from "../look";

import { GOBLIN_LANCER } from "./goblin-lancer";
import { GOBLIN_SHIELD } from "./goblin-shield";
import { ORC_LANCER } from "./orc-lancer";
import { ORC_MAGE } from "./orc-mage";
import { ORC_WARRIOR } from "./orc-warrior";
import { SKELETON_LANCER } from "./skeleton-lancer";

/** The monsters by species. */
export const TRADES_CREATURES = {
	"skeleton-lancer": SKELETON_LANCER,
	"goblin-lancer": GOBLIN_LANCER,
	"goblin-shield": GOBLIN_SHIELD,
	"orc-warrior": ORC_WARRIOR,
	"orc-mage": ORC_MAGE,
	"orc-lancer": ORC_LANCER,
} as const satisfies Record<(typeof TRADES_SPECIES)[number], StyleCreature>;
