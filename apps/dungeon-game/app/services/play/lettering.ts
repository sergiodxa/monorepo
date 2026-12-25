/**
 * Short texts written on the canvas with the game's own letters, for the few words that belong to the
 * picture instead of the page, such as the name over a door or over the life of a boss.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { GLYPHS } from "~/resources/art/pixel-font";

/** How wide a text is in the letters of the game, in units. */
export function widthOf(text: string): number {
	return Array.from(text).reduce(
		(sum, letter) => sum + (GLYPHS[letter]?.rows[0]!.length ?? 3) + 1,
		-1,
	);
}

/** Writes a text from its left end, on a baseline. */
export function write(
	context: CanvasRenderingContext2D,
	text: string,
	x: number,
	baseline: number,
): void {
	let left = x;
	for (let letter of text) {
		let glyph = GLYPHS[letter];
		for (let [row, keys] of (glyph?.rows ?? []).entries()) {
			for (let [column, key] of Array.from(keys).entries()) {
				if (key === "#") context.fillRect(left + column, baseline - glyph!.top + row, 1, 1);
			}
		}
		left += (glyph?.rows[0]!.length ?? 3) + 1;
	}
}
