/**
 * The emblem of the branch of portals: its seal with its sign, for beside its name.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { strike } from "./seal";

/** The emblem of portals. */
export const PORTALS = strike(
	{
		rim: "#f0c050",
		field: "#9c6018",
		shade: "#583010",
		main: "#203c84",
		light: "#90ecff",
		bright: "#ffffff",
	},
	[
		"...yyyy...",
		"..yyxxyy..",
		".yyxxxxyy.",
		".yxxzzxxy.",
		".yxzxxzxy.",
		".yxzxxxxy.",
		".yxxzzzxy.",
		".yyxxxxyy.",
		"..yyxxyy..",
		"...yyyy...",
	],
);
