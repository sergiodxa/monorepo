/**
 * The emblem of the branch of earth: its seal with its sign, for beside its name.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { strike } from "./seal";

/** The emblem of earth. */
export const EARTH = strike(
	{
		rim: "#e0b078",
		field: "#74503a",
		shade: "#442c24",
		main: "#d8a868",
		light: "#f8e0b0",
		bright: "#fff4d8",
	},
	[
		"..........",
		"....yy....",
		"...yyxx...",
		"...yxxx...",
		"..yyxxxk..",
		".yyxxkxxk.",
		".yxxkkxxx.",
		"yyxxxkyxxk",
		"yxxxkyyxxk",
		"kkkkkkkkkk",
	],
);
