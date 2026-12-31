/**
 * The foes' drawings and the colors that tell a common one from a stronger or a rare one. Archers and
 * guards are the skeleton carrying something else, and the bat is a figure of its own.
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
