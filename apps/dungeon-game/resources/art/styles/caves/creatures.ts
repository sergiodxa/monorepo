/**
 * How the monsters of the caves look, one file for each beside this one.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { CAVES_SPECIES } from "~/app/services/game/styles/caves/species";

import type { StyleCreature } from "../look";

import { GIANT_RAT } from "./giant-rat";
import { GOBLIN_MAGE } from "./goblin-mage";
import { KOBOLD } from "./kobold";
import { RAT } from "./rat";
import { SKELETON_MAGE } from "./skeleton-mage";
import { SLIME } from "./slime";
import { WANDERING_EYE } from "./wandering-eye";
import { ZOMBIE } from "./zombie";

/** The monsters by species. */
export const CAVES_CREATURES = {
	slime: SLIME,
	rat: RAT,
	"giant-rat": GIANT_RAT,
	kobold: KOBOLD,
	zombie: ZOMBIE,
	"goblin-mage": GOBLIN_MAGE,
	"skeleton-mage": SKELETON_MAGE,
	"wandering-eye": WANDERING_EYE,
} as const satisfies Record<(typeof CAVES_SPECIES)[number], StyleCreature>;
