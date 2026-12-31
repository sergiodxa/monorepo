/**
 * The jewel of the set of Morrigan: a ring, with something of its own in the setting.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { DARK } from "./metals";
import { ring } from "./mounting";

/** A ring of dark metal with the feather of a raven and a drop of blood. */
export const MORRIGAN_JEWEL = ring(
	["....fffF", "..ffFfF.", ".fFffF..", ".fFFF...", ".rrF....", "rwrR....", ".rR....."],
	{
		metal: DARK,
		colors: {
			feather: "#8478b8",
			"dark feather": "#443c70",
			blood: "#ff4c64",
			"dark blood": "#a02040",
			shine: "#ffd0d8",
		},
		keys: { f: "feather", F: "dark feather", r: "blood", R: "dark blood", w: "shine" },
	},
);
