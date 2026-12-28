/**
 * Every effect of the styles, by one name each.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { StyleEffects } from "./look";

import { BRONZE_EFFECTS } from "./bronze/effects";
import { CAVES_EFFECTS } from "./caves/effects";
import { CRYPT_EFFECTS } from "./crypt/effects";
import { LABYRINTH_EFFECTS } from "./labyrinth/effects";
import { LAIR_EFFECTS } from "./lair/effects";
import { LOOM_EFFECTS } from "./loom/effects";
import { MARSH_EFFECTS } from "./marsh/effects";
import { MINE_EFFECTS } from "./mine/effects";
import { REEF_EFFECTS } from "./reef/effects";
import { RIVERS_EFFECTS } from "./rivers/effects";
import { TEMPLE_EFFECTS } from "./temple/effects";
import { WILD_EFFECTS } from "./wild/effects";

/** The effects of every style, in one list. */
export const STYLE_EFFECTS: StyleEffects = {
	...MINE_EFFECTS,
	...LABYRINTH_EFFECTS,
	...MARSH_EFFECTS,
	...LOOM_EFFECTS,
	...TEMPLE_EFFECTS,
	...REEF_EFFECTS,
	...RIVERS_EFFECTS,
	...BRONZE_EFFECTS,
	...CRYPT_EFFECTS,
	...LAIR_EFFECTS,
	...CAVES_EFFECTS,
	...WILD_EFFECTS,
};
