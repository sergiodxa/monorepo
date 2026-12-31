/**
 * Draws pixel art by its shapes: rectangles, small grids and rules for each pixel, which come out as
 * the same grids of palette keys as the art written by hand. It suits stone and wood, whose detail is
 * mostly bevels and grain.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { TILE as UNITS } from "~/app/services/game/floor";

import type { Grid } from "./sprite";

import { keysOf } from "./bitmap";
import { DETAIL } from "./sprite";

/** The width of a tile, in pixels of the drawing. */
export const TILE = UNITS * DETAIL;

/**
 * A number from 0 to 1 for a place, always the same one, which scatters the grain of a surface
 * without two tiles ever disagreeing about it.
 */
export function grain(x: number, y: number, salt = 0): number {
	let mixed = Math.imul(x * 374761393 + y * 668265263 + salt * 1442695041, 1274126177);
	mixed = Math.imul(mixed ^ (mixed >>> 13), 1103515245);
	return ((mixed ^ (mixed >>> 16)) >>> 0) / 4294967296;
}

/** Picks the key of the first limit a value is under, or the last key when it is past them all. */
export function band(
	value: number,
	limits: ReadonlyArray<readonly [number, string]>,
	last: string,
): string {
	return limits.find(([limit]) => value < limit)?.[1] ?? last;
}

/** A drawing in progress, whose empty pixels are dots. */
export class Sketch {
	#keys: string[][];

	/** Starts empty, by default the size of a tile. */
	constructor(
		readonly height: number = TILE,
		readonly width: number = TILE,
	) {
		this.#keys = Array.from({ length: height }, () => Array.from({ length: width }, () => "."));
	}

	/** Fills a rectangle, leaving out what falls outside. */
	fill(x: number, y: number, width: number, height: number, key: string): this {
		for (let row = Math.max(0, y); row < Math.min(this.height, y + height); row++) {
			for (let column = Math.max(0, x); column < Math.min(this.width, x + width); column++) {
				this.#keys[row]![column] = key;
			}
		}
		return this;
	}

	/** Asks for the key of every pixel; null keeps the one there. */
	each(pick: (x: number, y: number) => string | null): this {
		for (let y = 0; y < this.height; y++) {
			for (let x = 0; x < this.width; x++) this.#keys[y]![x] = pick(x, y) ?? this.#keys[y]![x]!;
		}
		return this;
	}

	/** Sets a piece over the drawing, keeping what is under its empty pixels. A bitmap keeps the keys it was read by. */
	stamp(piece: Grid | Bitmap, x: number, y: number): this {
		let grid = piece instanceof Bitmap ? keysOf(piece) : piece;
		grid.forEach((row, line) => {
			Array.from(row).forEach((key, column) => {
				if (key !== ".") this.fill(x + column, y + line, 1, 1, key);
			});
		});
		return this;
	}

	/** The whole drawing. */
	grid(): string[] {
		return this.#keys.map((row) => row.join(""));
	}

	/** Cuts a drawing larger than a tile in tiles, named by their column and row, without the empty ones. */
	cut(name: string): Record<string, Grid> {
		let tiles: Record<string, Grid> = {};
		for (let row = 0; row * TILE < this.height; row++) {
			for (let column = 0; column * TILE < this.width; column++) {
				let grid = Array.from({ length: TILE }, (_, line) => {
					let keys = this.#keys[row * TILE + line]?.slice(column * TILE, (column + 1) * TILE) ?? [];
					return keys.join("").padEnd(TILE, ".");
				});
				if (grid.some((line) => /[^.]/.test(line))) tiles[`${name}-${column}-${row}`] = grid;
			}
		}
		return tiles;
	}

	/** One tile of the drawing, counted from the top. */
	tile(index = 0): string[] {
		return this.#keys.slice(index * TILE, (index + 1) * TILE).map((row) => row.join(""));
	}
}
