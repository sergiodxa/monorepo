/**
 * Pixel art as text: a grid of rows where each letter names a color of a palette. The same grid with
 * another palette is another variant, and layers stack by writing one grid over another.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Result } from "@sdxc/result";

import { Canvas, color } from "@sdxc/raster";
import { isFailure, success } from "@sdxc/result";

import type { Paint } from "./keeper";
import type { Packed } from "./packing";

import { KEEPER } from "./keeper";
import { pack, unpack } from "./packing";

/** Rows of palette keys, all the same length; a dot leaves its pixel empty. */
export type Grid = ReadonlyArray<string>;

/** The color of each key. A key without one stays empty. */
export type Palette = Readonly<Record<string, string>>;

/** A drawing ready for the game's canvas. */
export type Picture = HTMLCanvasElement;

/**
 * How many pixels of a drawing go in each unit of the game, whose tiles are 16 units wide. Places and
 * speeds are in units, so the art gains detail while every distance stays the same.
 */
export const DETAIL = 2;

/** A picture's size in units of the game. */
export function sizeOf(picture: Picture): { width: number; height: number } {
	return { width: picture.width / DETAIL, height: picture.height / DETAIL };
}

/** The closest place that starts on a whole pixel of the drawings. */
export function snap(place: number): number {
	return Math.round(place * DETAIL) / DETAIL;
}

/** Draws a picture by its upper left corner, on a canvas measured in units. */
export function place(
	context: CanvasRenderingContext2D,
	picture: Picture,
	x: number,
	y: number,
): void {
	let { height, width } = sizeOf(picture);
	context.drawImage(picture, x, y, width, height);
}

/** Makes each pixel of a grid a square of them. */
export function enlarge(grid: Grid): string[] {
	return grid.flatMap((row) => {
		let wide = Array.from(row)
			.map((key) => key.repeat(DETAIL))
			.join("");
		return Array.from({ length: DETAIL }, () => wide);
	});
}

/** Mirrors a grid from left to right. */
export function flip(grid: Grid): string[] {
	return grid.map((row) => Array.from(row).reverse().join(""));
}

/** Writes a layer over a grid from a row down, keeping what is under its dots. */
export function ink(grid: Grid, from: number, layer: Grid): string[] {
	return grid.map((row, y) => {
		let over = layer[y - from];
		if (over === undefined) return row;
		return Array.from(row)
			.map((key, x) => (over[x] === "." ? key : over[x]!))
			.join("");
	});
}

/** Paints a grid on a canvas, one square for each key. */
export function stamp(canvas: Canvas, grid: Grid, palette: Palette, x = 0, y = 0): void {
	grid.forEach((row, line) => {
		Array.from(row).forEach((key, column) => {
			let paint = palette[key];
			if (paint !== undefined) canvas.fillRect(x + column, y + line, 1, 1, color(paint));
		});
	});
}

/** A drawing as plain numbers, four for each pixel, which a thread can hand over to another. */
export interface Pixels {
	data: Uint8ClampedArray<ArrayBuffer>;
	width: number;
	height: number;
	/** The same drawing in little room, when the thread that painted it packed it too. */
	packed?: Packed;
}

/** Renders a canvas into numbers, on any thread. */
export async function toPixels(canvas: Canvas): Promise<Result<Pixels, Error>> {
	let rendered = await canvas.render({ thread: false });
	if (isFailure(rendered)) return rendered;
	let { data, height, width } = rendered.data;
	return success({ data: new Uint8ClampedArray(data), width, height });
}

/** Paints numbers as they are. */
function paintNumbers({ data, height, width }: Pixels): Paint {
	return (context) => context.putImageData(new ImageData(data, width, height), 0, 0);
}

/** Paints a packed drawing. It is made apart from the numbers, so holding it never holds them. */
function paintPacked(packed: Packed): Paint {
	return (context) => paintNumbers(unpack(packed))(context);
}

/**
 * Puts numbers in an element the game can draw many times a second. Only a packed copy stays with it, to
 * paint it again if the browser drops it; it is packed here when it does not come with the numbers.
 */
export function showPixels(pixels: Pixels): Picture {
	let { height, packed = pack(pixels), width } = pixels;
	return KEEPER.picture(width, height, paintPacked(packed), paintNumbers(pixels));
}

/** Renders a canvas into an element the game can draw many times a second. */
export async function toPicture(canvas: Canvas): Promise<Result<Picture, Error>> {
	let rendered = await toPixels(canvas);
	return isFailure(rendered) ? rendered : success(showPixels(rendered.data));
}

/** Renders a grid with a palette. */
export async function drawGrid(grid: Grid, palette: Palette): Promise<Result<Picture, Error>> {
	let canvas = new Canvas(grid[0]!.length, grid.length);
	stamp(canvas, grid, palette);
	return await toPicture(canvas);
}
