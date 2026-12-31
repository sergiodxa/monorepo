/**
 * The measuring grid drawn over a story, to see whether its elements line up. The browsing page
 * lays it over the story's iframe and a screenshot over the page itself, both from this style, so
 * they draw the same lines.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Direction } from "./view.js";

/** Smallest cell in CSS pixels, under which the lines hide the story. */
export const MIN_GRID = 4;

/** Largest cell in CSS pixels. */
export const MAX_GRID = 400;

/** A line that shows over light and dark pages alike. */
const LINE = "rgb(255 0 98 / 0.28)";

/** Whether a number is a size the grid can have. */
export function isGridSize(size: number): boolean {
	return Number.isInteger(size) && size >= MIN_GRID && size <= MAX_GRID;
}

/**
 * The backgrounds of a grid of `size` pixels. Lines take the first pixel of each cell, counted
 * from the top and from the side the page starts on, so an element `n` cells in starts on a line.
 */
export function gridStyle(size: number, dir?: Direction) {
	let end = dir === "rtl" ? "left" : "right";
	return {
		backgroundImage: ["bottom", end]
			.map((side) => `linear-gradient(to ${side}, ${LINE} 1px, transparent 1px)`)
			.join(", "),
		backgroundPosition: dir === "rtl" ? "top right" : "top left",
		backgroundSize: `${size}px ${size}px`,
	};
}
