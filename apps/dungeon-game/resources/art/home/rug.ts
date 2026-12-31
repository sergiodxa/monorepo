/**
 * The rug of the first home.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import type { Palette } from "../sprite";

import { Sketch, grain } from "../sketch";
import { drawn } from "../tileset";

/** The rug: a border of diamonds around a field with a star, and a fringe at both ends. */
function drawRug(): Sketch {
	let [width, height] = [120, 68];
	return new Sketch(height, width).each((x, y) => {
		let left = x - 4;
		if (left < 0 || left > 111) {
			let isThread = y % 4 === 1 || y % 4 === 2;
			if (!isThread || y < 2 || y > 65) return null;
			return y % 4 === 1 ? "w" : "W";
		}
		let inset = Math.min(left, 111 - left, y, height - 1 - y);
		if (inset === 0) return "o";
		if (inset < 3) return "D";
		if (inset < 5) return inset === 3 ? "Y" : "y";
		if (inset < 13) {
			let along = inset === Math.min(y, height - 1 - y) ? left : y;
			let away = Math.abs((along % 12) - 5.5) + Math.abs(inset - 8.5);
			if (away < 2) return "y";
			if (away < 4) return "D";
			return grain(x, y, 2) < 0.1 ? "R" : "r";
		}
		if (inset < 15) return inset === 13 ? "y" : "z";
		let [across, down] = [Math.abs(left - 55.5), Math.abs(y - 33.5)];
		let star = across / 2 + down;
		if (star < 4) return "Y";
		if (star < 7) return "D";
		if (star < 9) return "y";
		if (star < 15) return (x + y) % 6 === 0 ? "l" : "c";
		return y % 3 === 0 && grain(x >> 1, y, 3) < 0.4 ? "r" : "R";
	});
}

/** The rug in the middle of the room. */
export const RUG: Bitmap = drawn(drawRug(), {
	o: "#3a1828",
	D: "#782838",
	R: "#9a3440",
	r: "#b0444a",
	c: "#c85848",
	l: "#e88c68",
	Y: "#ffe08a",
	y: "#e0b048",
	z: "#a87434",
	w: "#f4e6c0",
	W: "#c0aa80",
} satisfies Palette);
