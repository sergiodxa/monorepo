/**
 * The monsters of the Orc Fortress, each declared in a file of its own beside this one.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Monster } from "../monster";

import type { FORTRESS_SPECIES } from "./species";

import { COMMON_CYCLOPS } from "./common-cyclops";
import { OGRE } from "./ogre";
import { ORC } from "./orc";
import { ORC_CROSSBOW } from "./orc-crossbow";

/** What each monster of the style is. */
export const FORTRESS_MONSTERS = {
	orc: ORC,
	"orc-crossbow": ORC_CROSSBOW,
	ogre: OGRE,
	"common-cyclops": COMMON_CYCLOPS,
} as const satisfies Record<(typeof FORTRESS_SPECIES)[number], Monster>;
