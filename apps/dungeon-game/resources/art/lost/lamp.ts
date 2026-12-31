/**
 * The lamp beside an adventurer who may not come back.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

/** Its outline and its light: burning beside somebody hurt, and out in the gray of who did not come back. */
const PALETTES = {
	default: { rim: "#28222c", core: "#fff8c0", flame: "#f8b030", glow: "#b06820" },
	remains: { rim: "#1f1d21", core: "#485058", flame: "#303840", glow: "#586068" },
};

/** The letter of each color in the rows. */
const KEYS = { o: "rim", c: "core", f: "flame", g: "glow" } as const;

/** A small lamp on the floor. */
export const LAMP = Bitmap.parse(
	["..oo..", ".oggo.", ".oooo.", "ogffgo", "ofccfo", "ogffgo", ".oooo."],
	{ palettes: PALETTES, keys: KEYS },
);
