/**
 * Tiles as bitmaps: families of them that share their colors, larger drawings cut in tiles, and the same tiles in
 * other colors. The tiles of a family share one palette, so it is read once however many there are.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { Sprite } from "@sdxc/pixel-art/sprite";

import type { Grid, Palette } from "./sprite";
import type { TileSet } from "./tiles";

import { bitmapOf, readerOf, rowsOf } from "./bitmap";
import { Sketch, TILE } from "./sketch";

/** Tiles by name, each one with its own colors. */
export type Tiles = Readonly<Record<string, Bitmap>>;

/** Tiles that one rule draws in one set of colors, with a frame for each. */
export type Family = Sprite<string, never>;

/** Reads the rows of some tiles that share a palette. */
export function tilesOf(rows: TileSet, palette: Palette): Tiles {
	return Object.fromEntries(
		Object.entries(rows).map(([name, grid]) => [name, bitmapOf({ grid, palette })]),
	);
}

/** The bitmap of a drawing, in the colors of a palette. */
export function drawn(drawing: Grid | Sketch, palette: Palette): Bitmap {
	return bitmapOf({ grid: drawing instanceof Sketch ? drawing.grid() : drawing, palette });
}

/** Reads drawings of one size that share a palette as the frames of a sprite. */
export function familyOf(
	drawings: Readonly<Record<string, Grid | Sketch>>,
	palette: Palette,
): Family {
	let frames = Object.entries(drawings).map(([name, one]) => [name, drawn(one, palette)] as const);
	return new Sprite({ frames: Object.fromEntries(frames) });
}

/** Puts together tiles from several places. A tile takes the place of an earlier one with its name. */
export function join(...sets: ReadonlyArray<Family | Tiles>): Tiles {
	let tiles: Record<string, Bitmap> = {};
	for (let set of sets) {
		if (set instanceof Sprite) for (let [name, tile] of set) tiles[name] = tile;
		else Object.assign(tiles, set);
	}
	return tiles;
}

/** The rows of a tile, written with the keys of the palette it was read with. */
export function rowsIn(tile: Bitmap, palette: Palette): string[] {
	return rowsOf(tile, readerOf(palette).keys);
}

/** Whether nothing is drawn on a bitmap. */
function isEmpty(bitmap: Bitmap): boolean {
	for (let y = 0; y < bitmap.height; y++)
		for (let x = 0; x < bitmap.width; x++) if (bitmap.get(x, y) !== null) return false;
	return true;
}

/** Cuts a drawing in tiles, named by their column and row, without the empty ones. */
export function cut(name: string, drawing: Bitmap): Tiles {
	return Object.fromEntries(piecesOf(name, drawing).filter(([, tile]) => !isEmpty(tile)));
}

/** Cuts a drawing in tiles as `cut` does, with the empty ones last, so whoever lays it needs only its size. */
export function cutWhole(name: string, drawing: Bitmap): Tiles {
	return { ...cut(name, drawing), ...Object.fromEntries(piecesOf(name, drawing)) };
}

/** The two tiles of a drawing a tile wide and two tall, named by which one is above. */
export function halves(name: string, drawing: Bitmap): Tiles {
	let [upper, lower] = piecesOf(name, drawing).map(([, tile]) => tile);
	return { [`${name}-upper`]: upper!, [`${name}-lower`]: lower! };
}

/** Every tile of a drawing with its name, row by row. */
function piecesOf(name: string, drawing: Bitmap): Array<[name: string, tile: Bitmap]> {
	let tiles: Array<[string, Bitmap]> = [];
	for (let row = 0; row * TILE < drawing.height; row++) {
		for (let column = 0; column * TILE < drawing.width; column++) {
			let corner = { x: column * TILE, y: row * TILE };
			let tile = drawing.crop({ ...corner, width: TILE, height: TILE });
			tiles.push([`${name}-${column}-${row}`, tile]);
		}
	}
	return tiles;
}

/** The frames of a sprite as tiles, named after it and each frame. */
export function named(name: string, sprite: Family): Tiles {
	return Object.fromEntries([...sprite].map(([frame, tile]) => [`${name}-${frame}`, tile]));
}

/** Cuts every frame of a sprite larger than a tile in tiles, named after it and each frame. */
export function cutFrames(name: string, sprite: Family): Tiles {
	return Object.assign(
		{},
		...sprite.frames.map((frame) => cut(`${name}-${frame}`, sprite.frame(frame))),
	);
}

/** Changes the colors of some tiles. The change is worked out once for all the ones that share theirs. */
export function repaint(
	tiles: Iterable<readonly [name: string, tile: Bitmap]>,
	change: (colors: Palette) => Palette,
): Tiles {
	let known = new Map<Palette, Palette>();
	let painted: Record<string, Bitmap> = {};
	for (let [name, tile] of tiles) {
		let { colors } = tile;
		let changed = known.get(colors) ?? change(colors);
		known.set(colors, changed);
		painted[name] = tile.recolor(changed);
	}
	return painted;
}

/** Puts some tiles in the colors of another palette with their keys. A key it lacks keeps its color. */
export function wear(
	tiles: Iterable<readonly [name: string, tile: Bitmap]>,
	palette: Palette,
): Tiles {
	let { default: painted } = readerOf(palette).palettes;
	return repaint(tiles, (colors) =>
		Object.fromEntries(
			Object.entries(colors).map(([name, color]) => [name, painted[name] ?? color]),
		),
	);
}
