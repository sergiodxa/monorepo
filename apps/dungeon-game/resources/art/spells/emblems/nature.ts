/**
 * The emblem of the branch of nature: its seal with its sign, for beside its name.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { strike } from "./seal";

/** The emblem of nature. */
export const NATURE = strike(
	{
		rim: "#c0e070",
		field: "#48702c",
		shade: "#28441c",
		main: "#8cd048",
		light: "#d8f890",
		bright: "#ffffff",
	},
	[
		".......yy.",
		".....yyyx.",
		"...yyyxyx.",
		"..yyyxyxx.",
		".yyyxyxxx.",
		".yyxyxxx..",
		".yxyxxxx..",
		".xyxxxx...",
		".y........",
		"y.........",
	],
);
