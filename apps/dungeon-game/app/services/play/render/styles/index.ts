/**
 * What every style shows in a room, and the only way the rest of the drawing asks for it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { NewStyleId } from "~/app/services/game/world/types";

import type { StyleStage } from "./stage";

import { AERIE_STAGE } from "./aerie";
import { BRONZE_STAGE } from "./bronze";
import { BURROW_STAGE } from "./burrow";
import { CASTLE_STAGE } from "./castle";
import { CATACOMBS_STAGE } from "./catacombs";
import { CRYPT_STAGE } from "./crypt";
import { DRAGONS_STAGE } from "./dragons";
import { FORTRESS_STAGE } from "./fortress";
import { GARDEN_STAGE } from "./garden";
import { GATE_STAGE } from "./gate";
import { LABYRINTH_STAGE } from "./labyrinth";
import { LAIR_STAGE } from "./lair";
import { LOOM_STAGE } from "./loom";
import { MARSH_STAGE } from "./marsh";
import { MINE_STAGE } from "./mine";
import { MOUNTAIN_STAGE } from "./mountain";
import { REEF_STAGE } from "./reef";
import { RIVERS_STAGE } from "./rivers";
import { SERPENTS_STAGE } from "./serpents";
import { SWAMP_STAGE } from "./swamp";
import { TEMPLE_STAGE } from "./temple";

/** The stages by style. */
export const STAGES: Readonly<Record<NewStyleId, StyleStage>> = {
	mine: MINE_STAGE,
	labyrinth: LABYRINTH_STAGE,
	marsh: MARSH_STAGE,
	loom: LOOM_STAGE,
	temple: TEMPLE_STAGE,
	reef: REEF_STAGE,
	rivers: RIVERS_STAGE,
	bronze: BRONZE_STAGE,
	crypt: CRYPT_STAGE,
	lair: LAIR_STAGE,
	mountain: MOUNTAIN_STAGE,
	castle: CASTLE_STAGE,
	gate: GATE_STAGE,
	fortress: FORTRESS_STAGE,
	serpents: SERPENTS_STAGE,
	swamp: SWAMP_STAGE,
	aerie: AERIE_STAGE,
	garden: GARDEN_STAGE,
	catacombs: CATACOMBS_STAGE,
	burrow: BURROW_STAGE,
	dragons: DRAGONS_STAGE,
};
