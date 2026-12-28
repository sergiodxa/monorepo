/**
 * A finished picture made of pixels, with the few operations the art needs over it. Pixels are never blended,
 * so what is drawn last replaces what was there.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Color } from "./colors";

/** Pixels in RGBA, and the point that goes over the center of the tile or under the feet. */
export interface Drawing {
	width: number;
	height: number;
	data: Uint8ClampedArray;
	anchorX: number;
	anchorY: number;
}

/** A fully transparent drawing. */
export function blank(width: number, height: number, anchorX: number, anchorY: number): Drawing {
	return { width, height, data: new Uint8ClampedArray(width * height * 4), anchorX, anchorY };
}

/** Sets one pixel; one outside the drawing is left out. */
export function dot(drawing: Drawing, x: number, y: number, color: Color, alpha = 255): void {
	if (x < 0 || y < 0 || x >= drawing.width || y >= drawing.height) return;
	drawing.data.set([color[0], color[1], color[2], alpha], (y * drawing.width + x) * 4);
}

/** Whether a pixel holds anything. */
export function filled(drawing: Drawing, x: number, y: number): boolean {
	if (x < 0 || y < 0 || x >= drawing.width || y >= drawing.height) return false;
	return (drawing.data[(y * drawing.width + x) * 4 + 3] ?? 0) > 0;
}

/** Puts one drawing over another, with its anchor at `x, y` of the one below. */
export function stamp(onto: Drawing, drawing: Drawing, x: number, y: number): void {
	for (let row = 0; row < drawing.height; row += 1) {
		for (let column = 0; column < drawing.width; column += 1) {
			let at = (row * drawing.width + column) * 4;
			if ((drawing.data[at + 3] ?? 0) === 0) continue;
			let toX = x - drawing.anchorX + column;
			let toY = y - drawing.anchorY + row;
			if (toX < 0 || toY < 0 || toX >= onto.width || toY >= onto.height) continue;
			onto.data.set(drawing.data.subarray(at, at + 4), (toY * onto.width + toX) * 4);
		}
	}
}

/** Drops the empty rows and columns around a drawing and keeps its anchor over the same pixel. */
export function cropped(drawing: Drawing): Drawing {
	let [left, top, right, bottom] = [drawing.width, drawing.height, -1, -1];
	for (let y = 0; y < drawing.height; y += 1) {
		for (let x = 0; x < drawing.width; x += 1) {
			if (!filled(drawing, x, y)) continue;
			left = Math.min(left, x);
			right = Math.max(right, x);
			top = Math.min(top, y);
			bottom = Math.max(bottom, y);
		}
	}
	if (right < 0) return blank(1, 1, 0, 0);
	let small = blank(
		right - left + 1,
		bottom - top + 1,
		drawing.anchorX - left,
		drawing.anchorY - top,
	);
	stamp(small, drawing, small.anchorX, small.anchorY);
	return small;
}
