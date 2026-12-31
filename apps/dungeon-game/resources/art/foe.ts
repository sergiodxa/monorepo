/**
 * The looks that tell a common foe from a stronger or a rare one, which every creature has colors for. The
 * drawings of the first foes are in the files of `foe/`.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Foe } from "~/app/services/game/types";

/** The looks a foe can have. */
export type FoeCoat = "common" | "strong" | "rare" | "rare-strong";

/** The look of a foe. */
export function coatOf(foe: Pick<Foe, "strong" | "rare">): FoeCoat {
	if (foe.rare) return foe.strong ? "rare-strong" : "rare";
	return foe.strong ? "strong" : "common";
}
