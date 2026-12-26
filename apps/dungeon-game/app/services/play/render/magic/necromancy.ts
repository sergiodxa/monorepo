/**
 * How necromancy is drawn in a room, where the darkness a mage throws shines as darkness.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { BranchDrawing } from "./drawing";

/** How necromancy draws what its spells do in a room. */
export const NECROMANCY_DRAWING: BranchDrawing<"necromancy"> = {
	zones: {},
	falls: {},
	shines: { "skeleton-mage/impact": "darkness", "skeleton-mage/explosion": "darkness" },
};
