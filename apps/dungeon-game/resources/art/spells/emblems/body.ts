/**
 * The emblem of the branch of body: its seal with its sign, for beside its name.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { strike } from "./seal";

/** The emblem of body. */
export const BODY = strike(
	{
		rim: "#f08c70",
		field: "#7c2c38",
		shade: "#4c1828",
		main: "#e09068",
		light: "#ffd0a4",
		bright: "#ffffff",
	},
	[
		"..yyyy....",
		".yyyyyx...",
		".yyyxkk...",
		"..yyxk....",
		"..yyx.yyy.",
		".yyyxyyyyx",
		".yyyyyyyyx",
		".yyyyyyyxx",
		"..yyyyyxx.",
		"...xxxxx..",
	],
);
