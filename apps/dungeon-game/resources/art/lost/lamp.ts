/**
 * The small lamp beside an adventurer found on the floor of a room, lit while they are alive and out when they are not.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

/** The lamp, by how whoever it belongs to is found. Its outline is the one of the figure beside it. */
const PALETTES = {
	default: { o: "#28222c", spark: "#fff8c0", flame: "#f8b030", glow: "#b06820" },
	lost: { spark: "#fff8c0", flame: "#f8b030", glow: "#b06820" },
	remains: { spark: "#485058", flame: "#303840", glow: "#586068" },
};

/** The lamp. */
export const LAMP = Bitmap.parse(
	["..oo..", ".o33o.", ".oooo.", "o3223o", "o2112o", "o3223o", ".oooo."],
	{ palettes: PALETTES, keys: { o: "o", 1: "spark", 2: "flame", 3: "glow" } },
);
