/**
 * The tiles of a patch that lies over a floor, as ice or deep snow: one for each way its sides can go on into the next
 * tile, with round corners where it ends.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Autotile } from "@sdxc/pixel-art/autotile";

import type { TileSet } from "../../tiles";

import { Sketch, TILE } from "../../sketch";

/** How far inside of its last pixel a patch begins, and how round its corners are. */
const EDGE = { inset: 3, round: 11 } as const;

/** Which of its neighbors a place of a patch goes on into. The tile for it is named after the `id`. */
export function patchTileAt(
	rows: ReadonlyArray<string>,
	column: number,
	row: number,
): Autotile.Shape {
	return Autotile.shapeAt(column, row, (x, y) => rows[y]?.[x] === "x");
}

/** How far inside the patch a pixel of a tile is, below zero out of it; each edge waves and meets the next tile. */
function depthAt(shape: Autotile.Shape, x: number, y: number): number {
	let wave = (along: number): number => Math.sin(((along + 0.5) / TILE) * Math.PI * 4) * 1.2;
	let far = [y + wave(x), TILE - 1 - x + wave(y), TILE - 1 - y + wave(x), x + wave(y)];
	let joins = [shape.top, shape.right, shape.bottom, shape.left];
	let open = far.map((distance, side) => (joins[side] ? Infinity : distance - EDGE.inset));
	let depth = Math.min(...open);
	for (let side = 0; side < 4; side++) {
		let [one, other] = [open[side]!, open[(side + 1) % 4]!];
		if (one >= EDGE.round || other >= EDGE.round) continue;
		depth = Math.min(depth, EDGE.round - Math.hypot(EDGE.round - one, EDGE.round - other));
	}
	return depth;
}

/** Draws the sixteen tiles of a patch, asking for the key of each pixel by how deep inside it is. */
export function drawPatchTiles(
	name: string,
	keyAt: (x: number, y: number, depth: number, shape: Autotile.Shape) => string | null,
): TileSet {
	return Object.fromEntries(
		Autotile.shapes().map((shape) => [
			`${name}-${shape.id}`,
			new Sketch()
				.each((x, y) => {
					let depth = depthAt(shape, x, y);
					return depth < 0 ? null : keyAt(x, y, depth, shape);
				})
				.tile(),
		]),
	);
}
