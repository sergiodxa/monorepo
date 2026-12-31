/**
 * Right-to-left helpers for the browser tests: puts the whole page in `dir="rtl"` for one
 * test, and reads which way a glyph ends up pointing once every CSS rotation and mirror on
 * it and its ancestors has applied, so a test names a side instead of a property.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { onTestFinished } from "vitest";

/** A side a glyph can point to. */
export type Side = "left" | "right" | "up" | "down";

/** Each side as a vector in CSS coordinates, where y grows downwards. */
const VECTORS: Record<Side, [x: number, y: number]> = {
	left: [-1, 0],
	right: [1, 0],
	up: [0, -1],
	down: [0, 1],
};

/** Lays the page out right to left until the running test ends. */
export function rightToLeft(): void {
	document.documentElement.dir = "rtl";
	onTestFinished(() => document.documentElement.removeAttribute("dir"));
}

/**
 * The rotation, scale and transform one element draws with, in the order CSS applies them.
 * An inline HTML box draws with none of them, whatever its style declares.
 */
function ownMatrix(element: Element): DOMMatrix {
	let { display, rotate, scale, transform } = getComputedStyle(element);
	let matrix = new DOMMatrix();
	if (display === "inline" && element instanceof HTMLElement) return matrix;
	if (rotate !== "none") matrix.rotateSelf(Number.parseFloat(rotate));
	if (scale !== "none") {
		let [x = 1, y = x] = scale.split(" ").map(Number);
		matrix.scaleSelf(x, y);
	}
	return transform === "none" ? matrix : matrix.multiplySelf(new DOMMatrix(transform));
}

/**
 * Which side a glyph points to on screen.
 *
 * @param glyph The icon or text arrow.
 * @param drawn The side its artwork points to before any CSS.
 * @example expect(facing(chevron, "right")).toBe("left");
 */
export function facing(glyph: Element, drawn: Side): Side {
	let matrix = new DOMMatrix();
	for (let node: Element | null = glyph; node; node = node.parentElement) {
		matrix = ownMatrix(node).multiply(matrix);
	}
	let [x, y] = VECTORS[drawn];
	let across = matrix.a * x + matrix.c * y;
	let down = matrix.b * x + matrix.d * y;
	if (Math.abs(across) > Math.abs(down)) return across < 0 ? "left" : "right";
	return down < 0 ? "up" : "down";
}
