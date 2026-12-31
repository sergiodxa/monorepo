/**
 * The emblem of the branch of lightning: its seal with its sign, for beside its name.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { strike } from "./seal";

/** The emblem of lightning. */
export const LIGHTNING = strike(
	{
		rim: "#c0a0f8",
		field: "#5c3c98",
		shade: "#382060",
		main: "#ffd848",
		light: "#fff8b0",
		bright: "#ffffff",
	},
	[
		".....yyy..",
		"....yyx...",
		"...yyx....",
		"..yyx.....",
		".yyyyyyx..",
		"...xyyx...",
		"...yyx....",
		"..yyx.....",
		"..yx......",
		".yx.......",
	],
);
