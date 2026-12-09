/**
 * Turns offsets into the source into 1-based lines and columns. The line starts are
 * indexed once per parse, so every node's position costs a binary search instead of
 * a rescan of the text before it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { Liquid } from "../index.js";

/** Maps offsets of one source to points, built once per parse. */
export class SourceMap {
	/** Offset each line starts at, in order. */
	private lineStarts: number[];

	/** @param source - The template text the offsets index into */
	constructor(source: string) {
		let starts = [0];
		let index = source.indexOf("\n");
		while (index !== -1) {
			starts.push(index + 1);
			index = source.indexOf("\n", index + 1);
		}
		this.lineStarts = starts;
	}

	/**
	 * @param offset - 0-based offset into the source
	 * @returns The point at that offset
	 */
	point(offset: number): Liquid.Point {
		let low = 0;
		let high = this.lineStarts.length - 1;
		while (low < high) {
			let middle = (low + high + 1) >> 1;
			if (this.lineStarts[middle]! <= offset) low = middle;
			else high = middle - 1;
		}
		return { line: low + 1, column: offset - this.lineStarts[low]! + 1, offset };
	}

	/**
	 * @param start - Offset of the first character
	 * @param end - Offset just past the last character
	 * @returns The position spanning both
	 */
	position(start: number, end: number): Liquid.Position {
		return { start: this.point(start), end: this.point(end) };
	}
}
