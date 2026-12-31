/**
 * The emblem of the branch of metal: its seal with its sign, for beside its name.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { strike } from "./seal";

/** The emblem of metal. */
export const METAL = strike(
	{
		rim: "#e0e8f0",
		field: "#5c6c7c",
		shade: "#34404c",
		main: "#a8b8c8",
		light: "#e8f0f8",
		bright: "#ffffff",
	},
	[
		"....yy....",
		".yy.yy.xx.",
		".yyyyyyxx.",
		"..yy..yx..",
		"yyy....yxx",
		"yyy....yxx",
		"..yy..xx..",
		".yyyyxxxx.",
		".yy.xx.xx.",
		"....xx....",
	],
);
