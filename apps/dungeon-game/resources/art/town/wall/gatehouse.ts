/**
 * The house over the gate of the town.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { Sketch, TILE, band, grain } from "../../sketch";
import { drawn } from "../../tileset";
import { TOWN_PALETTE } from "../palette";

import { bottomAt } from "./bottom";
import { stone } from "./stone";

/** The size of the gatehouse, and where its battlements are over the ones of the wall. */
const GATE = { width: TILE * 8, height: TILE * 7, top: 14, side: 14 } as const;

/** The house over the gate, eight tiles wide and seven high: battlements, banners and the closed doors. */
function drawGatehouse(): Sketch {
	let { height, side, top, width } = GATE;
	let sketch = new Sketch(height, width);
	sketch.each((x, y) => {
		if (x < side || x >= width - side || y < top) return null;
		let key = bottomAt(x + 10, y - top, height - top);
		if (key === ".") return null;
		return x === side || x === width - side - 1 ? "0" : key;
	});
	let middle = width / 2;
	let spring = height - 62;
	sketch.each((x, y) => {
		let far = Math.hypot(x - middle + 0.5, Math.min(0, y - spring) * 1.05);
		if (y < spring - 60 || far > 57) return null;
		if (far > 56) return "0";
		if (far > 44) {
			let turn =
				y < spring ? (Math.atan2(spring - y, x - middle + 0.5) / Math.PI) * 11 : (y - spring) / 13;
			let part = turn - Math.floor(turn);
			if (part < 0.09) return "T";
			let isKey = y < spring && Math.floor(turn) === 5;
			if (isKey) return far > 54 ? "u" : "v";
			return stone((x < middle ? 1.4 : 2.4) + (far > 54 ? -1 : 0) + (far < 46 ? 1.6 : 0));
		}
		if (far > 43) return "0";
		if (far > 36) return y < spring && far > 39 ? "T" : (x < middle && "Y") || "T";
		if (far > 35) return "0";
		return doorAt(x - middle, y - spring);
	});
	sketch
		.fill(middle - 58, height - 7, 116, 7, "0")
		.fill(middle - 57, height - 6, 114, 5, "V")
		.fill(middle - 57, height - 6, 114, 1, "R");
	for (let x of [middle - 76, middle + 60]) drawBanner(sketch, x, top + 74);
	drawCrest(sketch, middle, top + 58);
	return sketch;
}

/** The oak leaves of the gate, and the iron grille lowered over their upper half. */
function doorAt(x: number, y: number): string {
	let grille = y < 22;
	let bar = (((x + 64) % 12) + 12) % 12;
	let cross = (((y + 60) % 12) + 12) % 12;
	if (grille && bar <= 3) {
		if (bar === 3) return "0";
		return bar === 0 ? "6" : "7";
	}
	if (y >= 22 && y < 28 && bar < 4) {
		let point = y - 22;
		if (bar >= point / 2 && bar < 4 - point / 2) return bar < 2 ? "6" : "7";
	}
	if (grille && y < 20 && cross < 4) return cross === 3 ? "0" : (cross === 0 && "6") || "7";
	if (x === 0 || x === -1) return "0";
	if (y > 34 && y < 42) {
		if (y === 35 || y === 41) return "0";
		return (((x + 60) % 10) + 10) % 10 === 4 ? "6" : (y === 36 && "7") || "8";
	}
	if (Math.hypot(Math.abs(x) - 7, y - 48) < 4.2)
		return Math.hypot(Math.abs(x) - 7, y - 48) < 2 ? "0" : "u";
	let plank = (((x + 60) % 9) + 9) % 9;
	if (plank === 0) return "H";
	let wood = grain((x + 60) >> 1, (y + 70) >> 4, 170) > 0.8 ? "G" : "F";
	if (y < 26) return plank === 1 ? "F" : (wood === "F" && "G") || "H";
	return plank === 1 ? "E" : wood;
}

/** A long blue banner of the town with a golden tower. */
function drawBanner(sketch: Sketch, left: number, top: number): void {
	sketch
		.fill(left - 2, top, 22, 4, "0")
		.fill(left - 1, top + 1, 20, 2, "w")
		.fill(left - 1, top + 1, 20, 1, "u");
	sketch.each((x, y) => {
		let [across, down] = [x - left, y - top - 4];
		if (across < 0 || across > 17 || down < 0) return null;
		let end = 58 - Math.abs(across - 8.5);
		if (down > end) return null;
		if (across === 0 || across === 17 || down > end - 1) return "0";
		if (across < 3 || across > 14 || down > end - 3) return across < 9 ? "u" : "v";
		if (down < 3) return "ε";
		return band(
			(across + (down >> 4)) % 6,
			[
				[2, "β"],
				[5, "γ"],
			],
			"δ",
		);
	});
	sketch.stamp(
		["u.uu.u", "uuuuuv", ".uuuv.", ".u00v.", ".uuuv.", ".uuuv.", ".u00v.", "uu00vv", "uuuuvv"],
		left + 6,
		top + 22,
	);
}

/** The arms of the town over the arch. */
function drawCrest(sketch: Sketch, middle: number, top: number): void {
	sketch.each((x, y) => {
		let across = x - middle + 0.5;
		let down = y - top;
		if (down < 0 || down > 28) return null;
		let reach = down < 15 ? 12 : 12 * Math.sqrt(Math.max(0, 1 - ((down - 15) / 14) ** 2));
		if (Math.abs(across) > reach) return null;
		if (Math.abs(across) > reach - 1.2 || down < 1 || down > 27) return "0";
		if (Math.abs(across) > reach - 3 || down < 3) return across < 0 ? "u" : "v";
		return across < 0 === down < 14 ? "β" : "R";
	});
}

/** The house with its gate shut. */
export const GATEHOUSE: Bitmap = drawn(drawGatehouse(), TOWN_PALETTE);
