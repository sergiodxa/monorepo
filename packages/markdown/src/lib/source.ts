/**
 * Maps an index inside a leaf block's collected text back to the line and column
 * it was written on. Container prefixes and fence indentation are stripped before
 * inline parsing, so without this every inline node's position would be a guess.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { Markdown } from "../index.js";

/** The first character of a file, where a leaf with no lines reports every point. */
const ORIGIN: Markdown.Point = { line: 1, column: 1, offset: 0 };

/** One source line a leaf collected, and where its first character sits in the file. */
export interface Chunk {
	/** The line's text, with any container prefix already removed. */
	text: string;
	/** 1-based line in the source. */
	line: number;
	/** 1-based column in the source where {@link Chunk.text} starts. */
	column: number;
	/** 0-based offset in the source where {@link Chunk.text} starts. */
	offset: number;
}

/**
 * A leaf block's text together with the source coordinates each line came from.
 * Lines join with a newline, which is the text the inline phase reads.
 */
export class SourceText {
	/** Where each chunk begins inside {@link SourceText.value}. */
	#starts: number[] = [];

	#chunks: Chunk[];

	/**
	 * The two most recent lookups. Inline nodes are built left to right, so one node's
	 * end is usually the next one's start, and both nodes share that point.
	 */
	#recent: [number, Markdown.Point, number, Markdown.Point] = [-1, ORIGIN, -1, ORIGIN];

	/** The text the inline phase parses: every chunk, joined by newlines. */
	readonly value: string;

	/**
	 * @param chunks - The lines this leaf collected, in source order
	 */
	constructor(chunks: Chunk[]) {
		this.#chunks = chunks;

		let parts: string[] = [];
		let cursor = 0;

		for (let chunk of chunks) {
			this.#starts.push(cursor);
			parts.push(chunk.text);
			cursor += chunk.text.length + 1;
		}

		this.value = parts.join("\n");
	}

	/**
	 * Locates an index of {@link SourceText.value} in the original file. An index
	 * past the end clamps to the last chunk, so a node ending at the boundary
	 * still reports a point inside the document. Chunk starts ascend, so the lookup
	 * is a binary search and a leaf of many lines resolves each point in log time.
	 * A point asked for twice is the same object, so nodes that meet share it.
	 *
	 * @param index - Index into {@link SourceText.value}
	 * @returns The point in the source that index was written at
	 */
	point(index: number): Markdown.Point {
		let target = Math.max(0, Math.min(index, this.value.length));
		let recent = this.#recent;
		if (recent[0] === target) return recent[1];
		if (recent[2] === target) return recent[3];

		let point = this.#locate(target);
		recent[2] = recent[0];
		recent[3] = recent[1];
		recent[0] = target;
		recent[1] = point;

		return point;
	}

	/**
	 * @param target - Index into {@link SourceText.value}, already clamped to it
	 * @returns A new point for that index
	 */
	#locate(target: number): Markdown.Point {
		let at = 0;
		let high = this.#starts.length - 1;

		while (at < high) {
			let middle = (at + high + 1) >> 1;
			if ((this.#starts[middle] ?? 0) <= target) at = middle;
			else high = middle - 1;
		}

		let chunk = this.#chunks[at];
		if (!chunk) return ORIGIN;

		let start = this.#starts[at] ?? 0;
		let column = Math.min(target - start, chunk.text.length);

		return {
			line: chunk.line,
			column: chunk.column + column,
			offset: chunk.offset + column,
		};
	}

	/**
	 * @param start - Index into {@link SourceText.value} where the node begins
	 * @param end - Index one past the node's last character
	 * @returns The span in the source those indices cover
	 */
	position(start: number, end: number): Markdown.Position {
		return { start: this.point(start), end: this.point(end) };
	}
}

/**
 * The zero-width span at one point, for a node the source wrote nothing for —
 * a softbreak the block phase inserted, or a node a visitor built by hand.
 *
 * @param point - Where the empty span sits
 * @returns A position whose start and end are that point
 */
export function emptyPosition(point: Markdown.Point): Markdown.Position {
	return { start: point, end: point };
}

/**
 * Counts the spaces (and tabs, unless `spacesOnly`) a string ends with, reading
 * back from its end, so the cost is the length of the run alone however long the
 * line or paragraph before it is.
 *
 * @param value - The text whose end is measured
 * @param spacesOnly - Count spaces and stop at the first tab
 * @returns How many characters the trailing run holds
 */
export function trailingBlankLength(value: string, spacesOnly = false): number {
	let index = value.length;
	while (index > 0) {
		let char = value.charCodeAt(index - 1);
		if (char !== 32 && (spacesOnly || char !== 9)) break;
		index -= 1;
	}

	return value.length - index;
}

/**
 * Takes the spaces and tabs off a string's end in time proportional to the run.
 *
 * @param value - The text to trim
 * @returns The text without its trailing spaces and tabs
 */
export function trimTrailingBlanks(value: string): string {
	let length = trailingBlankLength(value);

	return length === 0 ? value : value.slice(0, value.length - length);
}
