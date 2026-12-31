/**
 * The shadow of a pillar that is not there.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { Sketch, TILE } from "../../sketch";
import { drawn } from "../../tileset";

import { FLOOR_COLORS } from "./colors";

/** The shadow of a pillar, from its foot to its head, away from the light of every room. */
export function drawShadow(): Bitmap {
	return drawn(
		new Sketch(TILE * 2, TILE * 3).each((x, y) => {
			let [across, down] = [x - 10, y - 10];
			let far = across * 0.87 + down * 0.5;
			let side = Math.abs(down * 0.87 - across * 0.5);
			let half = 9.4;
			if (far < 7) half = 12;
			else if (far > 70) half = 11;
			let past = Math.max(side - half, -far, far - 80);
			if (past > 1) return null;
			return past > -0.6 ? "X" : "x";
		}),
		FLOOR_COLORS,
	);
}
