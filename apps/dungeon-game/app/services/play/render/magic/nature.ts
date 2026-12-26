/**
 * How nature is drawn in a room: its animals are allies, so the branch has no places of its own.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { BranchDrawing } from "./drawing";

/** How nature draws what its spells do in a room. */
export const NATURE_DRAWING: BranchDrawing<"nature"> = {
	zones: {},
	falls: {},
};
