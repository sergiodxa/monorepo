/**
 * The monsters of the caves, each declared in a file of its own beside this one.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Monster } from "../monster";

import type { CAVES_SPECIES } from "./species";

import { GIANT_RAT } from "./giant-rat";
import { GOBLIN_MAGE } from "./goblin-mage";
import { KOBOLD } from "./kobold";
import { RAT } from "./rat";
import { SKELETON_MAGE } from "./skeleton-mage";
import { SLIME } from "./slime";
import { WANDERING_EYE } from "./wandering-eye";
import { ZOMBIE } from "./zombie";

/** What each monster is. */
export const CAVES_MONSTERS = {
	slime: SLIME,
	rat: RAT,
	"giant-rat": GIANT_RAT,
	kobold: KOBOLD,
	zombie: ZOMBIE,
	"wandering-eye": WANDERING_EYE,
	"goblin-mage": GOBLIN_MAGE,
	"skeleton-mage": SKELETON_MAGE,
} as const satisfies Record<(typeof CAVES_SPECIES)[number], Monster>;
