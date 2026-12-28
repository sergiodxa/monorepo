/**
 * The monsters that came with the Catacombs, each declared in a file of its own beside this one.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Monster } from "../monster";

import type { CATACOMBS_SPECIES } from "./species";

import { CRAWLING_HAND } from "./crawling-hand";
import { GHOUL } from "./ghoul";
import { SKELETON_MAGE } from "./skeleton-mage";
import { ZOMBIE } from "./zombie";

/** What each monster of the style is. */
export const CATACOMBS_MONSTERS = {
	zombie: ZOMBIE,
	"skeleton-mage": SKELETON_MAGE,
	ghoul: GHOUL,
	"crawling-hand": CRAWLING_HAND,
} as const satisfies Record<(typeof CATACOMBS_SPECIES)[number], Monster>;
