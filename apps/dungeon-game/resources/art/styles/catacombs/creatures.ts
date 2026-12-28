/**
 * How the monsters of the Catacombs look, one file for each beside this one.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { CATACOMBS_SPECIES } from "~/app/services/game/styles/catacombs/species";

import type { StyleCreature } from "../look";

import { CRAWLING_HAND } from "./crawling-hand";
import { GHOUL } from "./ghoul";
import { SKELETON_MAGE } from "./skeleton-mage";
import { ZOMBIE } from "./zombie";

/** The monsters by species. */
export const CATACOMBS_CREATURES = {
	zombie: ZOMBIE,
	"skeleton-mage": SKELETON_MAGE,
	ghoul: GHOUL,
	"crawling-hand": CRAWLING_HAND,
} as const satisfies Record<(typeof CATACOMBS_SPECIES)[number], StyleCreature>;
