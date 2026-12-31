/**
 * The colors of the icons and the grimoires of the branch of nature.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { NATURE } from "../../nature/colors";

/** The coats of the animals over the green of the branch. */
export const COATS = {
	...NATURE,
	a: "#e0ac74",
	b: "#a87048",
	c: "#68402c",
	f: "#fff0d8",
	e: "#7dff8c",
	k: "#1d1626",
};

/** The coats as they are, for the animals that wear them unchanged. */
export const COAT_ICONS = { default: COATS };

/** The cover of its grimoires, and the sign over it in `x`, `y` and `z`. */
export const NATURE_COVER = {
	default: {
		c: "#6c8c3c",
		C: "#38582c",
		D: "#1e3018",
		x: "#ecffb8",
		y: "#b4ec60",
		z: "#ffffff",
	},
};
