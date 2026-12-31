/**
 * The iron of the traps, in the floor of each stratum.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Palette } from "../../sprite";

/** Iron and the light of a warning. */
const IRON: Palette = {
	w: "#fff8d8",
	s: "#ccd4e4",
	t: "#7c84a0",
	o: "#ffb040",
	r: "#e0482c",
};

/** The colors of the traps in the floor of a stratum. */
export function ironIn(palette: Palette): Palette {
	return {
		...IRON,
		0: palette["0"]!,
		p: palette["e"]!,
		k: palette["d"]!,
		m: palette["b"]!,
		l: palette["f"]!,
	};
}
