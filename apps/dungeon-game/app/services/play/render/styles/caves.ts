/**
 * What the monsters of the caves put on others and shows wherever they are: the bones of a skeleton mage around
 * whoever they protect.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { hasBones } from "~/app/services/game/styles/caves/bone-shield";

import { drawEffectAt } from "../studio";

import type { StyleStage } from "./stage";

/** What the caves show over a foe. */
export const CAVES_STAGE: Pick<StyleStage, "over"> = {
	/** Draws the bones circling, so it can be seen that the next blow will be lost. */
	over(brush, scene, foe) {
		if (hasBones(scene.game, foe))
			drawEffectAt(brush, "caves/bone-shield", foe, { time: scene.time });
	},
};
