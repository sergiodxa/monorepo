/**
 * The strokes the icons of what the character owns share: an outline around any drawing, and long things laid from
 * the lower left corner to the upper right one.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Grid } from "./sprite";

/** The width and height of an icon, in pixels. */
export const ICON_SIZE = 16;

/** The outline of the icons, which also stand on dark windows. */
export const EDGE = "#0a0818";

/** Draws an icon by asking for the key of each pixel, and gives it an outline. */
export function trace(pick: (x: number, y: number) => string | null): string[] {
	let at = (x: number, y: number) =>
		x < 1 || y < 1 || x > ICON_SIZE - 2 || y > ICON_SIZE - 2 ? null : pick(x, y);
	return Array.from({ length: ICON_SIZE }, (_row, y) =>
		Array.from({ length: ICON_SIZE }, (_key, x) => {
			let key = at(x, y);
			if (key !== null) return key;
			let isEdge = at(x - 1, y) ?? at(x + 1, y) ?? at(x, y - 1) ?? at(x, y + 1);
			return isEdge === null ? "." : "o";
		}).join(""),
	);
}

/** Gives an outline to a grid drawn without one. */
export function outline(grid: Grid): string[] {
	return trace((x, y) => {
		let key = grid[y]?.[x] ?? ".";
		return key === "." ? null : key;
	});
}

/**
 * Draws something long from the lower left corner to the upper right one. The rule receives how far a
 * pixel is along it, from 0 to 30, and how far to its lower side.
 */
export function slant(pick: (along: number, aside: number) => string | null): string[] {
	return trace((x, y) => pick(x + 15 - y, x - 15 + y));
}
