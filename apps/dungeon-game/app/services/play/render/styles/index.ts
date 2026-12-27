/**
 * What every style shows in a room, and the only way the rest of the drawing asks for it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { NewStyleId } from "~/app/services/game/world/types";

import type { StyleStage } from "./stage";

import { BRONZE_STAGE } from "./bronze";
import { CRYPT_STAGE } from "./crypt";
import { LABYRINTH_STAGE } from "./labyrinth";
import { LAIR_STAGE } from "./lair";
import { LOOM_STAGE } from "./loom";
import { MARSH_STAGE } from "./marsh";
import { MINE_STAGE } from "./mine";
import { REEF_STAGE } from "./reef";
import { RIVERS_STAGE } from "./rivers";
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
};
