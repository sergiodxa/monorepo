/**
 * How a part of a figure is drawn: from each side, in rows that begin where the part does, so whoever puts a character
 * together lays every part by the same corner. A part nobody sees from a side is clear there.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";
import { Sprite } from "@sdxc/pixel-art/sprite";

import type { Grid } from "../sprite";

import { LETTERS } from "./letters";

/** The sides a figure is drawn from; the left one is the right one mirrored. */
export type View = "down" | "side" | "up";

/** Every side, in the order they are listed. */
export const VIEWS: ReadonlyArray<View> = ["down", "side", "up"];

/** Some rows of a drawing, and the first row they cover. */
export type Layer = readonly [row: number, grid: Grid];

/** A part from each side, whose anchor is the upper left corner of the figure. */
export type Sides = Sprite<View>;

/** The size of a figure. */
export const FIGURE = { width: 16, height: 24 } as const;

/** A row with nothing drawn. */
const EMPTY_ROW = ".".repeat(FIGURE.width);

/** Draws a part from its rows on each side, all in a frame as tall as they need together. */
export function sidesOf(layers: Readonly<Partial<Record<View, Layer>>>): Sides {
	let drawn = Object.values(layers);
	let from = Math.min(...drawn.map(([row]) => row));
	let to = Math.max(...drawn.map(([row, grid]) => row + grid.length));
	let frame = (view: View) => {
		let [row, grid] = layers[view] ?? [from, []];
		let rows = Array.from({ length: to - from }, (_, y) => grid[y + from - row] ?? EMPTY_ROW);
		return Bitmap.parse(rows, { palettes: LETTERS, anchor: { x: 0, y: -from } });
	};
	return new Sprite({
		frames: { down: frame("down"), side: frame("side"), up: frame("up") },
	}) as unknown as Sides;
}
