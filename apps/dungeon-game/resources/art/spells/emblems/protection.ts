/**
 * The emblem of the branch of protection: its seal with its sign, for beside its name.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { strike } from "./seal";

/** The emblem of protection. */
export const PROTECTION = strike(
	{
		rim: "#ffe0a0",
		field: "#6c7ca8",
		shade: "#40486c",
		main: "#e8b040",
		light: "#fff0c8",
		bright: "#ffffff",
	},
	[
		".xx.xx.xx.",
		".xyxxxxyx.",
		".xyyyyyyx.",
		".xyyxxyyx.",
		".xyxxxxyx.",
		".xyxxxxyx.",
		".xyyxxyyx.",
		"..xyyyyx..",
		"...xyyx...",
		"....xx....",
	],
);
