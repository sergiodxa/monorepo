/**
 * The wall along the bottom of the town, with its battlements and its outer face.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { Sketch, TILE, band } from "../../sketch";
import { drawn } from "../../tileset";
import { TOWN_PALETTE } from "../palette";

import { blockAt, carveSlit, faceAt, stone, wayAt } from "./stone";

/** How many pixels a stretch of wall goes on for before it repeats. */
export const REPEAT = TILE * 4;

/** The heights of the wall along the bottom, from the back of its top down to the ground. */
const BOTTOM = { parapet: 18, way: 38, teeth: 56, corbel: 68, height: TILE * 5 } as const;

/** Whether a tooth of the battlements stands at a place along the wall, and how far in it is. */
function toothAt(along: number): number | null {
	let place = ((along % 32) + 32) % 32;
	return place < 20 ? place : null;
}

/** The top and the outer face of the wall along the bottom, whose back starts at a height. */
export function bottomAt(x: number, y: number, height: number): string {
	let { corbel, parapet, teeth, way } = BOTTOM;
	let tooth = toothAt(x + 26);
	if (y < parapet) {
		if (tooth === null) {
			if (y < 7) return ".";
			if (y === 7) return "0";
			if (y < 10) return "U";
			return y === parapet - 1 ? "0" : "X";
		}
		if (y === 0 || tooth === 0 || tooth === 19) return "0";
		if (y < 7) return tooth < 3 || y < 2 ? "R" : "U";
		if (y === 7) return "Y";
		if (y === parapet - 1) return "0";
		return tooth > 16 ? "Y" : "X";
	}
	if (y < parapet + 4) return "Y";
	if (tooth !== null && y >= way && y < teeth) {
		if (y === way || tooth === 0 || tooth === 19) return "0";
		if (y < way + 8) return tooth < 3 || y < way + 2 ? "R" : "U";
		if (y === way + 8) return "V";
		return tooth > 16 ? "Y" : "W";
	}
	if (y < teeth - 8) return wayAt(x, y);
	if (y < teeth)
		return y === teeth - 8
			? "Y"
			: band(
					y - teeth + 8,
					[
						[3, "U"],
						[4, "V"],
					],
					"W",
				);
	if (y < teeth + 5) return y === teeth ? "U" : (y === teeth + 4 && "T") || "V";
	if (y < corbel + 4) {
		let step = (x + 4) % 16;
		if (step < 8) {
			let round = y > corbel ? Math.abs(step - 3.5) > 7 - (y - corbel) * 1.5 : false;
			if (!round) return step === 0 || step === 7 ? "0" : (step < 3 && "U") || "W";
		}
		return y < corbel - 2 ? "0" : "T";
	}
	if (y < corbel + 9) return y < corbel + 7 ? "T" : faceShade(x, y, height);
	return y === height - 1 ? "0" : faceAt(x, y, height);
}

/** The outer face where the battlements leave it in the shade. */
function faceShade(x: number, y: number, height: number): string {
	let block = blockAt(x, y, REPEAT);
	return block === null || y > height ? "T" : stone(block + 1.4);
}

/** The wall along the bottom, four tiles long, with a slit in it. */
function drawBottom(): Sketch {
	let sketch = new Sketch(BOTTOM.height, REPEAT);
	sketch.each((x, y) => bottomAt(x, y, BOTTOM.height));
	carveSlit(sketch, 63, 92);
	return sketch;
}

/** A stretch of the wall with a slit, which repeats along the map. */
export const BOTTOM_WALL: Bitmap = drawn(drawBottom(), TOWN_PALETTE);
