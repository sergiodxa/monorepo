/**
 * The four coats of an animal, which keeps its garland in all of them. Shared by the drawings of the beasts of
 * the grove.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Palette } from "../../sprite";
import type { CreatureDrawing } from "../creature";

import { coatsOf } from "../creature";

/** The colors of the garland and of the eyes, the same in every animal and every coat. */
const GROVE: Palette = { g: "#c4f468", G: "#6cc444", k: "#3c8438", y: "#fff0a0", x: "#7dff8c" };

/** The four coats of an animal, which keeps its garland in all of them. */
export function coatOf(common: Palette): CreatureDrawing["palettes"] {
	let kept = { ...GROVE, ...common };
	return coatsOf(kept, { strong: kept, rare: kept, "rare-strong": kept });
}
