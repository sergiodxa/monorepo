/**
 * The numbers of the skeletons, goblins and orcs with a trade, one file for each beside this one.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Monster } from "../monster";

import type { TRADES_SPECIES } from "./species";

import { GOBLIN_LANCER } from "./goblin-lancer";
import { GOBLIN_SHIELD } from "./goblin-shield";
import { ORC_LANCER } from "./orc-lancer";
import { ORC_MAGE } from "./orc-mage";
import { ORC_WARRIOR } from "./orc-warrior";
import { SKELETON_LANCER } from "./skeleton-lancer";

/** What each monster is. */
export const TRADES_MONSTERS = {
	"skeleton-lancer": SKELETON_LANCER,
	"goblin-lancer": GOBLIN_LANCER,
	"goblin-shield": GOBLIN_SHIELD,
	"orc-warrior": ORC_WARRIOR,
	"orc-mage": ORC_MAGE,
	"orc-lancer": ORC_LANCER,
} as const satisfies Record<(typeof TRADES_SPECIES)[number], Monster>;
