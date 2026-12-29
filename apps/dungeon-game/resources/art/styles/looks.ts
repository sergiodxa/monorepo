/**
 * The look of every style, or null for one whose rooms still look as those of its stratum.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { NewStyleId } from "~/app/services/game/world/types";

import type { StyleLook } from "./look";

import { AERIE_LOOK } from "./aerie/look";
import { BRONZE_LOOK } from "./bronze/look";
import { BURROW_LOOK } from "./burrow/look";
import { CASTLE_LOOK } from "./castle/look";
import { CATACOMBS_LOOK } from "./catacombs/look";
import { CRYPT_LOOK } from "./crypt/look";
import { DRAGONS_LOOK } from "./dragons/look";
import { FORTRESS_LOOK } from "./fortress/look";
import { GARDEN_LOOK } from "./garden/look";
import { GATE_LOOK } from "./gate/look";
import { LABYRINTH_LOOK } from "./labyrinth/look";
import { LAIR_LOOK } from "./lair/look";
import { LOOM_LOOK } from "./loom/look";
import { MARSH_LOOK } from "./marsh/look";
import { MINE_LOOK } from "./mine/look";
import { MOUNTAIN_LOOK } from "./mountain/look";
import { REEF_LOOK } from "./reef/look";
import { RIVERS_LOOK } from "./rivers/look";
import { SERPENTS_LOOK } from "./serpents/look";
import { SWAMP_LOOK } from "./swamp/look";
import { TEMPLE_LOOK } from "./temple/look";

/** The looks by style. */
export const STYLE_LOOKS: Readonly<Record<NewStyleId, StyleLook | null>> = {
	mine: MINE_LOOK,
	labyrinth: LABYRINTH_LOOK,
	marsh: MARSH_LOOK,
	loom: LOOM_LOOK,
	temple: TEMPLE_LOOK,
	reef: REEF_LOOK,
	rivers: RIVERS_LOOK,
	bronze: BRONZE_LOOK,
	crypt: CRYPT_LOOK,
	lair: LAIR_LOOK,
	mountain: MOUNTAIN_LOOK,
	castle: CASTLE_LOOK,
	gate: GATE_LOOK,
	fortress: FORTRESS_LOOK,
	serpents: SERPENTS_LOOK,
	swamp: SWAMP_LOOK,
	aerie: AERIE_LOOK,
	garden: GARDEN_LOOK,
	catacombs: CATACOMBS_LOOK,
	burrow: BURROW_LOOK,
	dragons: DRAGONS_LOOK,
};
