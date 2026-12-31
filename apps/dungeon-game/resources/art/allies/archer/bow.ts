/**
 * The bow of the archer: the one of the character in bone, by how far its string is drawn.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Sprite } from "@sdxc/pixel-art/sprite";

import { rowsOf } from "../../bitmap";
import { dress } from "../../creatures/figure";
import { BOWS } from "../../weapons";

/** Bone for the wood, with tips and grip of the cloth it wears. */
const COLORS = {
	default: {
		o: "#0e2228",
		g: "#2fae96",
		G: "#1c6c68",
		b: "#f0ecd0",
		a: "#f0ecd0",
		k: "#d8d0b0",
		K: "#b0a888",
		w: "#7dffe0",
	},
} as const;

/** The keys of its rows, which name the colors too. */
const KEYS = { o: "o", g: "g", G: "G", b: "b", a: "a", k: "k", K: "K", w: "w" } as const;

/** The bow at rest, half drawn and drawn. */
export const BOW = new Sprite({
	frames: {
		rest: dress(rowsOf(BOWS.iron.frame("rest"), KEYS), COLORS, [0, 0]),
		half: dress(rowsOf(BOWS.iron.frame("half"), KEYS), COLORS, [0, 0]),
		full: dress(rowsOf(BOWS.iron.frame("full"), KEYS), COLORS, [0, 0]),
	},
});
