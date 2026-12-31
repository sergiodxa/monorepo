/**
 * The emblem of the branch of necromancy: its seal with its sign, for beside its name.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { strike } from "./seal";

/** The emblem of necromancy. */
export const NECROMANCY = strike(
	{
		rim: "#90c8b8",
		field: "#30504c",
		shade: "#182c30",
		main: "#c8d0b8",
		light: "#f8f4e0",
		bright: "#90ffd8",
		accent: "#142428",
	},
	[
		"..yyyyyy..",
		".yyyyyyyx.",
		".yyyyyyyx.",
		".ykkyykkx.",
		".ykzyykzx.",
		".yyyyyyyx.",
		"..yykkyx..",
		"...yyyx...",
		"...ykykx..",
		"...ykykx..",
	],
);
