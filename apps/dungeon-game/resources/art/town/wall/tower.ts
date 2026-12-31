/**
 * The round towers of the wall.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { Sketch, TILE, band, grain } from "../../sketch";
import { drawn } from "../../tileset";
import { TOWN_PALETTE } from "../palette";

import { blockAt, carveSlit, stone } from "./stone";

/** What makes a round tower: its width at the body, and where its head, its eaves and its tip are. */
interface TowerShape {
	width: number;
	height: number;
	/** The middle of the tower across the drawing. */
	middle: number;
	half: number;
	tip: number;
	eaves: number;
	head: number;
}

const TOWER: TowerShape = {
	width: TILE * 4,
	height: TILE * 10,
	middle: 64,
	half: 41,
	tip: 26,
	eaves: 136,
	head: 170,
};

/** How dark a round surface is by how far across it a pixel is, from -1 to 1, lit from the left. */
function roundShade(across: number): number {
	let limits = [-0.62, -0.1, 0.3, 0.62, 0.84];
	let tones = [1, 0, 1, 2, 3, 4];
	if (across < -0.86) return 2;
	return tones[limits.filter((limit) => across >= limit).length]!;
}

/** A round tower with its head and its blue pointed roof. */
export function drawTower(shape: TowerShape = TOWER): Sketch {
	let { eaves, half, head, height, middle, tip, width } = shape;
	let sketch = new Sketch(height, width);
	let roofHalf = half + 13;
	sketch.each((x, y) => {
		let off = x - middle + 0.5;
		let share = (y - tip) / (eaves - tip);
		let reach = roofHalf * (share * 0.82 + share ** 3 * 0.18);
		let sag = (radius: number, depth: number) =>
			Math.sqrt(Math.max(0, 1 - (off / radius) ** 2)) * depth;
		let hem = eaves + sag(roofHalf, 15);
		if (y >= tip && Math.abs(off) <= (y > eaves ? roofHalf : reach) && y <= hem) {
			if (Math.abs(off) > (y > eaves ? roofHalf : reach) - 1.2 || y > hem - 1.2) return "0";
			if (y > hem - 4) return off < 0 ? "v" : "w";
			if (y > hem - 5) return "ε";
			let across = off / Math.max(1, y > eaves ? roofHalf : reach);
			let tone = roundShade(across);
			let level = y - sag(roofHalf, 15) * Math.max(0, share);
			let row = Math.floor(level / 9);
			let line = level - row * 9;
			let turn = Math.asin(Math.max(-1, Math.min(1, across))) * 5 + (row % 2) * 0.5;
			let place = turn - Math.floor(turn);
			if (line < 1.2) tone += 1.2;
			else if (place < 0.1) tone += 1;
			else if (line > 6 && place < 0.55) tone -= 0.6;
			return ["α", "β", "γ", "δ", "ε"][Math.max(0, Math.min(4, Math.round(tone + 0.6)))]!;
		}
		let wide = half + 7;
		let headFoot = head + sag(wide, 12);
		if (y > eaves && y <= headFoot && Math.abs(off) <= wide) {
			if (Math.abs(off) > wide - 1.2 || y > headFoot - 1.2) return "0";
			let across = off / wide;
			let shade = roundShade(across) + 1.2;
			let under = y - eaves - sag(wide, 15);
			if (under < 6) return "T";
			if (y > headFoot - 5) return stone(shade - 0.6);
			let block = blockAt(
				Math.round(Math.asin(across) * 44 + 200),
				Math.round(y - sag(wide, 12)),
				128,
				3,
			);
			return block === null ? "T" : stone(block + shade - 2);
		}
		let foot = height - 13 + sag(half, 12);
		if (y > head && y <= foot && Math.abs(off) <= half) {
			if (Math.abs(off) > half - 1.2 || y > foot - 1.2) return "0";
			let across = off / half;
			let shade = roundShade(across);
			let under = y - head - sag(half + 7, 12);
			if (under < 5) return "T";
			let turn = Math.round(Math.asin(across) * 40 + 200);
			let toFoot = foot - y;
			if (toFoot < 5 + grain(x >> 2, 5, 166) * 15 && grain(x >> 1, y >> 1, 167) > 0.3) {
				return band(
					grain(x >> 1, y, 168) + shade * 0.12,
					[
						[0.35, "K"],
						[0.8, "L"],
					],
					"M",
				);
			}
			let block = blockAt(turn, Math.round(y - sag(half, 12)), 128, 5);
			if (block === null) return "T";
			return stone(block + shade - 1 + (under < 9 ? 1.4 : 0));
		}
		return null;
	});
	sketch
		.fill(middle - 1, tip - 22, 2, 26, "0")
		.fill(middle - 2, tip - 24, 4, 4, "0")
		.fill(middle - 1, tip - 23, 2, 2, "u");
	sketch.stamp(
		[
			"0000.......",
			"0δγγ000000.",
			"0δγβββββγ0.",
			"0δγβββγγ0..",
			"0δγββββγγ0.",
			"0δγγ000000.",
			"0000.......",
		],
		middle + 1,
		tip - 18,
	);
	for (let [x, y] of [
		[-14, head + 24],
		[16, head + 72],
	] as const)
		carveSlit(sketch, middle + x, y + 10);
	carveWindow(sketch, middle, eaves + 22);
	return sketch;
}

/** A small arched window in the head of a tower. */
function carveWindow(sketch: Sketch, middle: number, y: number): void {
	sketch.each((x, line) => {
		let off = Math.abs(x - middle + 0.5);
		let down = line - y;
		if (down < 0 || down > 20) return null;
		let reach = down < 7 ? Math.sqrt(49 - (7 - down) ** 2) : 7;
		if (off > reach) return null;
		if (off > reach - 1.5 || down > 18) return "V";
		if (off > reach - 2.5 || down > 17) return "0";
		return off < 1 || down === 10 ? "0" : (down < 7 && "N") || "O";
	});
}

/** The tower, whose windows light up at dusk. */
export const TOWER_PIECE: Bitmap = drawn(drawTower(), TOWN_PALETTE);
