/**
 * The emblem of the branch of forge: its seal with its sign, for beside its name.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { strike } from "./seal";

/** The emblem of forge. */
export const FORGE = strike(
	{
		rim: "#a8b0d0",
		field: "#464c6c",
		shade: "#282a40",
		main: "#c0c8dc",
		light: "#f0f4ff",
		bright: "#ffc060",
	},
	[
		"........z.",
		"......z...",
		".........z",
		"yyyyyyyyy.",
		".xxxyyyyxx",
		"...xyyxx..",
		"....yx....",
		"....yx....",
		"..xyyyxx..",
		".xyyyyyxx.",
	],
);
