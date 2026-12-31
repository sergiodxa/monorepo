/**
 * The way out of the first home.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { Sketch, band, grain } from "../sketch";
import { drawn } from "../tileset";

/**
 * The home's door to the street, open in the wall closest to the player: a mat before it, and the
 * light of the day over its threshold.
 */
export const HOME_EXIT: Bitmap = drawn(
	new Sketch(52, 88).each((x, y) => {
		let side = Math.min(x, 87 - x);
		if (y < 18) {
			if (side < 14) return null;
			if (side === 14 || y === 0 || y === 17) return "o";
			if (side < 17 || y < 3 || y > 14) return "y";
			return (x + y) % 4 === 0 ? "r" : "R";
		}
		if (side < 8)
			return band(
				side,
				[
					[1, "o"],
					[3, "h"],
					[6, "k"],
					[7, "D"],
				],
				"o",
			);
		let glow = (y - 18) / 34 - side * 0.004 + (grain(x >> 1, y >> 1, 9) - 0.5) * 0.16;
		if (y === 26 || y === 34) return glow > 0.5 ? "w" : "K";
		return band(
			glow,
			[
				[0.18, "K"],
				[0.42, "k"],
				[0.68, "h"],
				[0.9, "w"],
			],
			"W",
		);
	}),
	{
		o: "#28222c",
		h: "#d69a5c",
		k: "#b07840",
		K: "#8a5a34",
		D: "#64402a",
		w: "#f4cf8c",
		W: "#fff2c4",
		y: "#e0b048",
		r: "#4f7cc0",
		R: "#3d609f",
	},
);
