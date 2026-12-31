/**
 * The stall of the market.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { Sketch, TILE } from "../../sketch";
import { drawn } from "../../tileset";
import { TOWN_PALETTE } from "../palette";
import { ground, outline } from "../shapes";

/** A market stall, three tiles wide and three high: fruit and bread under a striped cloth. */
export function drawStall(): Sketch {
	let sketch = new Sketch(TILE * 3, TILE * 3);
	for (let x of [5, 87]) {
		sketch
			.fill(x, 26, 4, 64, "F")
			.fill(x, 26, 1, 64, "E")
			.fill(x + 3, 26, 1, 64, "H");
	}
	sketch.fill(9, 38, 78, 20, "H");
	sketch.fill(3, 58, 90, 10, "E").fill(3, 58, 90, 1, "B").fill(3, 68, 90, 20, "F");
	sketch.fill(3, 68, 90, 2, "G");
	for (let x = 13; x < 90; x += 10) sketch.fill(x, 70, 1, 18, "G");
	let goods = [
		["3", "Q"],
		["v", "u"],
		["J", "I"],
		["w", "E"],
	] as const;
	for (let [index, [paint, light]] of goods.entries()) {
		let x = 8 + index * 20;
		sketch.fill(x - 1, 53, 18, 9, "G").fill(x, 54, 16, 7, "H");
		for (let fruit = 0; fruit < 7; fruit++) {
			let isUpper = fruit > 3;
			let [at, up] = [x + (fruit % 4) * 4 + (isUpper ? 2 : 0), isUpper ? 50 : 54];
			sketch.fill(at, up, 4, 5, "0").fill(at, up, 3, 4, paint).fill(at, up, 2, 2, light);
		}
	}
	sketch.each((x, y) => {
		if (x < 1 || x > 94 || y < 8 || y > 36) return null;
		let step = (x + 5) % 12;
		let isBlue = Math.floor((x + 5) / 12) % 2 === 0;
		if (y > (step > 0 && step < 11 ? 36 : 33)) return null;
		if (y < 11) return isBlue ? "α" : "g";
		if (y === 26) return isBlue ? "ε" : "D";
		if (y > 26) return isBlue ? "δ" : "C";
		return isBlue ? "γ" : "R";
	});
	return ground(outline(sketch), 48, 88, 47, 5);
}

/** The stall under its blue cloth. */
export const STALL: Bitmap = drawn(drawStall(), TOWN_PALETTE);
