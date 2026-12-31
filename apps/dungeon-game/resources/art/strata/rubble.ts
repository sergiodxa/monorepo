/**
 * The pillars of a boss's room as they break: the pillar of the stratum with cracks and missing
 * pieces, and what is left of it on the floor, made of its own stone.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Grid } from "../sprite";
import type { Family } from "../tileset";

import { grain, Sketch, TILE } from "../sketch";
import { CRACKS } from "../tiles/marks";
import { familyOf, rowsIn } from "../tileset";

import type { Kit } from "./kit";

/** The pieces that fell, from the one furthest back: center, half sizes and how high it lies. */
const PIECES = [
	[9, 11, 7, 5, 5],
	[21, 6, 5, 4, 7],
	[15, 14, 7, 6, 8],
	[5, 19, 5, 4, 3],
	[26, 19, 5, 5, 4],
	[16, 24, 8, 5, 5],
	[8, 27, 3.4, 2.6, 2],
	[27, 28, 2.8, 2.2, 2],
] as const;

/** The key of the pillar's own stone at a pixel, past its outline and its empty corners. */
function stoneAt(pillar: Grid, x: number, y: number): string {
	for (let step = 0; step < TILE; step++) {
		let key = pillar[(y + step) % pillar.length]![(x + step * 3) % TILE]!;
		if (key !== "." && key !== "0") return key;
	}
	return "0";
}

/** Draws a pillar cracked and in pieces from the two tiles of the whole one. */
export function drawBreaking({ palette, tiles }: Kit): Family {
	let pillar = ["upper", "lower"].flatMap((half) => rowsIn(tiles[`pillar-${half}`]!, palette));
	let cracks = [CRACKS[0], CRACKS[3]];
	let cracked = new Sketch(TILE * 2).each((x, y) => pillar[y]![x]!);
	cracked.each((x, y) => {
		let isStone = pillar[y]![x] !== ".";
		if (!isStone) return null;
		let bite = Math.min(
			Math.hypot(x - 27, (y - 10) * 0.9) - 6,
			Math.hypot(x - 6, y - 36) - 4.4,
			Math.hypot(x - 25, y - 47) - 3.6,
		);
		bite += (grain(x, y, 161) - 0.5) * 1.6;
		if (bite < 0) return ".";
		if (bite < 1.4) return "0";
		let crack = cracks[y > 26 ? 1 : 0]![(y + (y > 26 ? 5 : 2)) % TILE]![x];
		return crack === "d" ? "0" : null;
	});
	let rubble = new Sketch();
	rubble.each((x, y) => (Math.hypot((x - 16) / 16, (y - 21) / 10.5) < 1 ? "S" : null));
	for (let [index, [cx, cy, across, down, height]] of PIECES.entries()) {
		rubble.each((x, y) => {
			let top = Math.max(Math.abs(x - cx) / across, Math.abs(y - cy) / down);
			let cut = (Math.abs(x - cx) / across + Math.abs(y - cy) / down) * 0.66;
			let far = Math.max(top, cut);
			let front = Math.max(Math.abs(x - cx) / across, Math.abs(y - cy - height) / down, cut * 0.8);
			let isTop = far <= 1;
			let isFront = !isTop && y > cy && front <= 1;
			if (!isTop && !isFront) return null;
			let edge = isTop ? far > 1 - 1 / down : front > 1 - 1 / down;
			let isRim = Math.abs(x - cx) > across - 1 || (isTop ? y < cy - down + 1 : edge);
			if (isRim) return "0";
			if (isTop) return stoneAt(pillar, (x + index * 5) % TILE, 9 + ((y + index * 3) % 8));
			return edge ? "0" : stoneAt(pillar, 24, 34 + ((x + y) % 12));
		});
	}
	let rows = {
		"pillar-cracked-upper": cracked.tile(0),
		"pillar-cracked-lower": cracked.tile(1),
		rubble: rubble.tile(),
	};
	return familyOf(rows, palette);
}
