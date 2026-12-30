/**
 * A drawing as shapes instead of pixels on a canvas, for the places where a page takes a picture by its
 * outline: an icon among the letters of a menu, or the frame of a window.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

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

/** A drawing as the address of a picture, for a style that asks for one. */
export function addressOf(grid: Grid, palette: Palette): string {
	let [width, height] = [grid[0]!.length, grid.length];
	let shapes = [...pathsOf(grid)].map(
		([key, path]) => `<path d="${path}" fill="${palette[key]}"/>`,
	);
	let picture = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" shape-rendering="crispEdges">${shapes.join("")}</svg>`;
	return `data:image/svg+xml,${encodeURIComponent(picture)}`;
}
