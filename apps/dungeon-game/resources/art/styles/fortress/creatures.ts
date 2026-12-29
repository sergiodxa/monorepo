/**
 * How the monsters of the Orc Fortress look.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { FORTRESS_SPECIES } from "~/app/services/game/styles/fortress/species";

import type { StyleCreature } from "../look";

import { COMMON_CYCLOPS } from "./common-cyclops";
import { OGRE } from "./ogre";
import { ORC } from "./orc";
import { ORC_CROSSBOW } from "./orc-crossbow";

/** The monsters by species. */
export const FORTRESS_CREATURES = {
	orc: ORC,
	"orc-crossbow": ORC_CROSSBOW,
	ogre: OGRE,
	"common-cyclops": COMMON_CYCLOPS,
} as const satisfies Record<(typeof FORTRESS_SPECIES)[number], StyleCreature>;
