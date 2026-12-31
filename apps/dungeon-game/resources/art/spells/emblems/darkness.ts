/**
 * The emblem of the branch of darkness: its seal with its sign, for beside its name.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { strike } from "./seal";

/** The emblem of darkness. */
export const DARKNESS = strike(
	{
		rim: "#b070d8",
		field: "#3c1c5c",
		shade: "#200e38",
		main: "#e880f0",
		light: "#fce0ff",
		bright: "#ffffff",
	},
	[
		"...xxxx...",
		"..xyyx....",
		".xyyx.....",
		".xyx....y.",
		"xyyx...yzy",
		"xyyx....y.",
		".xyx......",
		".xyyx...x.",
		"..xyyxxx..",
		"...xxxx...",
	],
);
