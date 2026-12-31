/**
 * A drawing as shapes instead of pixels on a canvas, for the places where a page takes a picture by its
 * outline: an icon among the letters of a menu, or the frame of a window.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art";

import type { Grid, Palette } from "./sprite";

/** One path for each color of a drawing, with a rectangle for each run of the same color. */
export function pathsOf(grid: Grid): Map<string, string> {
	let paths = new Map<string, string>();
	for (let [y, row] of grid.entries()) {
		for (let { 0: run, index: x } of row.matchAll(/([^.])\1*/g)) {
			paths.set(run[0]!, `${paths.get(run[0]!) ?? ""}M${x} ${y}h${run.length}v1h-${run.length}z`);
		}
	}
	return paths;
}

/** Some pixels of the same color, one beside another on a row. */
export interface Run {
	/** The name of the color in the bitmap. */
	color: string;
	x: number;
	y: number;
	width: number;
}

/** The runs of each bitmap already read, which stay for as long as the bitmap does. */
const RUNS = new WeakMap<Bitmap<any, any>, ReadonlyArray<Run>>();

/** The runs of a finished bitmap, row by row. They are read once, so whatever draws it often can ask each time. */
export function runsOf(bitmap: Bitmap<any, any>): ReadonlyArray<Run> {
	let known = RUNS.get(bitmap);
	if (known !== undefined) return known;
	let runs: Run[] = [];
	for (let y = 0; y < bitmap.height; y++) {
		for (let x = 0, end = 0; x < bitmap.width; x = end) {
			let color = bitmap.get(x, y);
			end = x + 1;
			while (end < bitmap.width && bitmap.get(end, y) === color) end++;
			if (color !== null) runs.push({ color, x, y, width: end - x });
		}
	}
	RUNS.set(bitmap, runs);
	return runs;
}

/** The paths of each bitmap already traced. */
const PATHS = new WeakMap<Bitmap<any, any>, ReadonlyMap<string, string>>();

/** The same paths for a finished bitmap, by the name of each color and traced once. */
export function bitmapPaths(bitmap: Bitmap<any, any>): ReadonlyMap<string, string> {
	let known = PATHS.get(bitmap);
	if (known !== undefined) return known;
	let paths = new Map<string, string>();
	for (let { color, width, x, y } of runsOf(bitmap)) {
		paths.set(color, `${paths.get(color) ?? ""}M${x} ${y}h${width}v1h-${width}z`);
	}
	PATHS.set(bitmap, paths);
	return paths;
}

/** A drawing as the address of a picture, for a style that asks for one. */
export function addressOf(grid: Grid, palette: Palette): string {
	let [width, height] = [grid[0]!.length, grid.length];
	let shapes = [...pathsOf(grid)].map(
		([key, path]) => `<path d="${path}" fill="${palette[key]}"/>`,
	);
	let picture = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" shape-rendering="crispEdges">${shapes.join("")}</svg>`;
	return `data:image/svg+xml,${encodeURIComponent(picture)}`;
}
