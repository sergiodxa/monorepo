/**
 * The arrow of the archer: the one of the character, of bone and light.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { rowsOf } from "../../bitmap";
import { dress } from "../../creatures/figure";
import { ARROWS } from "../../weapons";

/** Bone for the wood and light for the feathers. */
const COLORS = {
	default: {
		o: "#0e2228",
		w: "#7dffe0",
		k: "#d8d0b0",
		a: "#a8dcd8",
		A: "#5c9ca4",
		b: "#d0fff0",
	},
} as const;

/** The keys of its rows, which name the colors too. */
const KEYS = { o: "o", w: "w", k: "k", a: "a", A: "A", b: "b" } as const;

/** The arrow. */
export const ARROW = dress(rowsOf(ARROWS.iron, KEYS), COLORS, [0, 0]);
