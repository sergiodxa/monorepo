/**
 * The look of every style, or null for one whose rooms still look as those of its stratum.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { NewStyleId } from "~/app/services/game/world/types";

import type { StyleLook } from "./look";

import { BRONZE_LOOK } from "./bronze/look";
import { CRYPT_LOOK } from "./crypt/look";
import { LABYRINTH_LOOK } from "./labyrinth/look";
import { LAIR_LOOK } from "./lair/look";
import { LOOM_LOOK } from "./loom/look";
import { MARSH_LOOK } from "./marsh/look";
import { MINE_LOOK } from "./mine/look";
import { REEF_LOOK } from "./reef/look";
import { RIVERS_LOOK } from "./rivers/look";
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
};
