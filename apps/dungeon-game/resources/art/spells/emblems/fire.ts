/**
 * The emblem of the branch of fire: its seal with its sign, for beside its name.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { strike } from "./seal";

/** The emblem of fire. */
export const FIRE = strike(
	{
		rim: "#ff9058",
		field: "#b02c30",
		shade: "#701c30",
		main: "#ff9838",
		light: "#ffd850",
		bright: "#fff8c8",
	},
	[
		"....x.....",
		"....xx....",
		"...xxx....",
		"..xxyx.x..",
		"..xyyxxx..",
		".xxyyyyxx.",
		".xyyzyyyx.",
		".xyzzzyyx.",
		"..xyzzyx..",
		"...xxxx...",
	],
);
