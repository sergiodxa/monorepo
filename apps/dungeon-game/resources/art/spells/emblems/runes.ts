/**
 * The emblem of the branch of runes: its seal with its sign, for beside its name.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { strike } from "./seal";

/** The emblem of runes. */
export const RUNES = strike(
	{
		rim: "#a0b4f0",
		field: "#404c80",
		shade: "#242c50",
		main: "#7c9cff",
		light: "#d8e4ff",
		bright: "#ffffff",
	},
	[
		"..........",
		".yy....yx.",
		".yyy..yyx.",
		".yyyyyyyx.",
		".yy.yy.yx.",
		".yy.yy.yx.",
		".yyyyyyyx.",
		".yyy..yyx.",
		".yy....yx.",
		"..........",
	],
);
