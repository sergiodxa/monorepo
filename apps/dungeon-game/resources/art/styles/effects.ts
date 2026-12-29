/**
 * Every effect of the styles, by one name each.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { StyleEffects } from "./look";

import { AERIE_EFFECTS } from "./aerie/effects";
import { BRONZE_EFFECTS } from "./bronze/effects";
import { BURROW_EFFECTS } from "./burrow/effects";
import { CASTLE_EFFECTS } from "./castle/effects";
import { CATACOMBS_EFFECTS } from "./catacombs/effects";
import { CAVES_EFFECTS } from "./caves/effects";
import { CRYPT_EFFECTS } from "./crypt/effects";
import { DRAGONS_EFFECTS } from "./dragons/effects";
import { ELEMENTALS_EFFECTS } from "./elementals/effects";
import { FORTRESS_EFFECTS } from "./fortress/effects";
import { GARDEN_EFFECTS } from "./garden/effects";
import { GATE_EFFECTS } from "./gate/effects";
import { LABYRINTH_EFFECTS } from "./labyrinth/effects";
import { LAIR_EFFECTS } from "./lair/effects";
import { LOOM_EFFECTS } from "./loom/effects";
import { MARSH_EFFECTS } from "./marsh/effects";
import { MINE_EFFECTS } from "./mine/effects";
import { MOUNTAIN_EFFECTS } from "./mountain/effects";
import { REEF_EFFECTS } from "./reef/effects";
import { RIVERS_EFFECTS } from "./rivers/effects";
import { SERPENTS_EFFECTS } from "./serpents/effects";
import { SWAMP_EFFECTS } from "./swamp/effects";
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
	...MOUNTAIN_EFFECTS,
	...CASTLE_EFFECTS,
	...GATE_EFFECTS,
	...FORTRESS_EFFECTS,
	...SERPENTS_EFFECTS,
	...SWAMP_EFFECTS,
	...AERIE_EFFECTS,
	...GARDEN_EFFECTS,
	...CATACOMBS_EFFECTS,
	...BURROW_EFFECTS,
	...DRAGONS_EFFECTS,
	...CAVES_EFFECTS,
	...WILD_EFFECTS,
	...ELEMENTALS_EFFECTS,
};
