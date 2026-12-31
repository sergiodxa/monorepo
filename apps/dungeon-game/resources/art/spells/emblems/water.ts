/**
 * The emblem of the branch of water: its seal with its sign, for beside its name.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { strike } from "./seal";

/** The emblem of water. */
export const WATER = strike(
	{
		rim: "#80c8f8",
		field: "#1c58a4",
		shade: "#103064",
		main: "#58b0f0",
		light: "#c4ecff",
		bright: "#ffffff",
	},
	[
		"....xx....",
		"....xx....",
		"...xyxx...",
		"...xyxx...",
		"..xyyxxx..",
		"..xyxxxx..",
		".xyyxxxxx.",
		".xyxxxxxx.",
		"..xyxxxx..",
		"...xxxx...",
	],
);
