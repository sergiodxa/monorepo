/**
 * The jewel of the set of Pollux: a ring, with something of its own in the setting.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { GOLD } from "./metals";
import { ring } from "./mounting";

/** A ring of gold with two stones side by side, each under its star. */
export const POLLUX_JEWEL = ring(
	[".y....n.", "yyy..nnn", ".y....n.", "rwr..cwc", "rrrRCccc", ".rRYYCc."],
	{
		metal: GOLD,
		colors: {
			"day star": "#fff8b0",
			"night star": "#b8e4ff",
			ruby: "#f06850",
			"dark ruby": "#a83844",
			shine: "#ffffff",
			sapphire: "#58a0f0",
			"dark sapphire": "#305ca8",
			clasp: "#e0a030",
		},
		keys: {
			y: "day star",
			n: "night star",
			r: "ruby",
			R: "dark ruby",
			w: "shine",
			c: "sapphire",
			C: "dark sapphire",
			Y: "clasp",
		},
	},
);
