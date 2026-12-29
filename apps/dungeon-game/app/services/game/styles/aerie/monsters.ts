/**
 * The monsters that came with the Harpies' Nest, each declared in a file of its own beside this one.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Monster } from "../monster";

import type { AERIE_SPECIES } from "./species";

import { FEATHERED_BEAR } from "./feathered-bear";
import { GRIFFIN } from "./griffin";
import { HARPY } from "./harpy";

/** What each monster of the style is. */
export const AERIE_MONSTERS = {
	harpy: HARPY,
	griffin: GRIFFIN,
	"feathered-bear": FEATHERED_BEAR,
} as const satisfies Record<(typeof AERIE_SPECIES)[number], Monster>;
