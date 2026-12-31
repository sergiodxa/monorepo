/**
 * The drawings of the glow that gathers loot: a round golden light with a white heart, the red it turns to
 * over something there is no room for, and its picture in the menus. Round and warm, it reads as a friend
 * beside the wisp, which is a tall blue flame with a face.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

/** The colors of the glow: gold at work, and red while something does not fit. */
const COLORS = {
	default: { s: "#e08a2838", h: "#e08a28b0", y: "#ffc648", w: "#fffbe0" },
	red: { s: "#c0203838", h: "#c02038b0", y: "#ff4a3c", w: "#ffd8c8" },
} as const;

/** The glow, with two pixels for each unit of the game. */
export const GLOW: Bitmap<keyof (typeof COLORS)["default"], "red"> = Bitmap.parse(
	[
		"....sssss....",
		"...sssssss...",
		"..sshhhhhss..",
		".sshyyyyyhss.",
		"sshyywwwyyhss",
		"sshywwwwwyhss",
		"sshywwwwwyhss",
		"sshywwwwwyhss",
		"sshyywwwyyhss",
		".sshyyyyyhss.",
		"..sshhhhhss..",
		"...sssssss...",
		"....sssss....",
	],
	{ palettes: COLORS },
);

/** The colors of the trail it leaves, from the closest to it to the farthest. */
export const GLOW_TRAIL = ["#ffe08a", "#ffc648", "#e08a28"] as const;

/** The glow with its trail behind, for the menus and the wiki. */
export const GLOW_ICON: Bitmap<"o" | "h" | "y" | "w" | "t"> = Bitmap.parse(
	[
		"................",
		".......oooo.....",
		".....oohhhhoo...",
		"....ohhyyyyhho..",
		"....ohyyyyyyho..",
		"...ohyywwwwyyho.",
		"...ohyywwwwyyho.",
		"...ohyywwwwyyho.",
		"...ohyyywwyyyho.",
		"....ohyyyyyyho..",
		"..y.ohhyyyyhho..",
		".....oohhhhoo...",
		"...h...oooo.....",
		".y...h..........",
		"...t............",
		"t...............",
	],
	{
		palettes: { default: { o: "#8a4a18", h: "#e08a28", y: "#ffc648", w: "#fffbe0", t: "#c87820" } },
	},
);
