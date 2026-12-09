/**
 * Line marks on code blocks: attributes that list line numbers, such as `highlight=[5]` or a
 * diff's `add` and `remove`, read, set from the selection and carried along as lines are
 * typed or deleted, so a mark stays on the line it was put on.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Markdown } from "@sdxc/markdown";

import type { EditorState } from "./state.js";
import type { Path } from "./tree.js";

import { ordered } from "./state.js";
import { nodeAt, replaceAt, samePath } from "./tree.js";

/** The lines a selection covers in one code block, counted from 1 and inclusive. */
export interface CodeLines {
	/** Where the code block sits. */
	path: Path;
	block: Markdown.Code;
	from: number;
	to: number;
}

/**
 * @returns The lines the selection covers when both of its ends sit in one code block, or
 * `undefined` when it starts or ends anywhere else
 */
export function selectedCodeLines(state: EditorState): CodeLines | undefined {
	let [from, to] = ordered(state.selection);
	if (!samePath(from.path, to.path)) return undefined;
	let block = nodeAt(state.document, from.path);
	if (block?.type !== "code") return undefined;
	return {
		path: from.path,
		block,
		from: lineAt(block.content, from.offset),
		to: lineAt(block.content, to.offset),
	};
}

/** @returns The line, counted from 1, that a character offset into `content` falls on */
export function lineAt(content: string, offset: number): number {
	let line = 1;
	for (let index = 0; index < Math.min(offset, content.length); index++) {
		if (content[index] === "\n") line++;
	}
	return line;
}

/**
 * @returns The line numbers the attribute `name` lists, or none when it holds anything other
 * than a list of whole numbers
 */
export function markedLines(block: Markdown.Code, name: string): number[] {
	let value = block.attributes[name];
	if (!Array.isArray(value)) return [];
	return value.every((line) => typeof line === "number" && Number.isInteger(line))
		? (value as number[])
		: [];
}

/**
 * @returns The mark every selected line carries among `marks`, `null` when they carry none,
 * or `undefined` when the selection is outside a code block or its lines differ
 */
export function lineMarkAt(
	state: EditorState,
	marks: readonly string[],
): string | null | undefined {
	let lines = selectedCodeLines(state);
	return lines && sharedMark(lines.block, lines.from, lines.to, marks);
}

/**
 * @returns The mark every line from `from` to `to` carries among `marks`, `null` when they
 * carry none, or `undefined` when they differ
 */
export function sharedMark(
	block: Markdown.Code,
	from: number,
	to: number,
	marks: readonly string[],
): string | null | undefined {
	let shared: string | null | undefined;
	for (let line = from; line <= to; line++) {
		let mark = markOf(block, line, marks);
		if (shared === undefined) shared = mark;
		else if (shared !== mark) return undefined;
	}
	return shared;
}

/** @returns The last of `marks` that lists `line`, which is the one a line draws with */
export function markOf(
	block: Markdown.Code,
	line: number,
	marks: readonly string[],
): string | null {
	let found: string | null = null;
	for (let name of marks) if (markedLines(block, name).includes(line)) found = name;
	return found;
}

/**
 * Marks the selected lines of a code block with `mark`, taking them out of every other
 * attribute in `marks`, or clears them from all of `marks` when `mark` is `null`.
 *
 * @example setLineMark(state, "highlight", ["highlight", "add", "remove"])
 */
export function setLineMark(
	state: EditorState,
	mark: string | null,
	marks: readonly string[],
): EditorState {
	let lines = selectedCodeLines(state);
	if (!lines) return state;
	let block = markLines(lines.block, lines.from, lines.to, mark, marks);
	return { ...state, document: replaceAt(state.document, lines.path, [block]) };
}

/**
 * @returns `block` with lines `from` to `to` marked with `mark` and taken out of every other
 * attribute in `marks`, or cleared from all of them when `mark` is `null`; an attribute left
 * listing no line is removed, so the fence writes back without it
 */
export function markLines(
	block: Markdown.Code,
	from: number,
	to: number,
	mark: string | null,
	marks: readonly string[],
): Markdown.Code {
	let picked = new Set<number>();
	for (let line = from; line <= to; line++) picked.add(line);
	let attributes = { ...block.attributes };
	for (let name of new Set([...marks, ...(mark === null ? [] : [mark])])) {
		let kept = markedLines(block, name).filter((line) => !picked.has(line));
		let next = name === mark ? [...kept, ...picked] : kept;
		if (next.length > 0) attributes[name] = [...next].sort((a, b) => a - b);
		else delete attributes[name];
	}
	return { ...block, attributes };
}

/**
 * @returns `next` with the marks in `marks` moved to follow its lines: lines added or removed
 * between the two versions of the block shift every mark after them, and a mark on a removed
 * line goes with it
 */
export function followLines(
	previous: Markdown.Code,
	next: Markdown.Code,
	marks: readonly string[],
): Markdown.Code {
	if (previous.content === next.content) return next;
	let before = previous.content.split("\n");
	let after = next.content.split("\n");
	let head = 0;
	while (head < before.length && head < after.length && before[head] === after[head]) head++;
	let tail = 0;
	while (
		tail < before.length - head &&
		tail < after.length - head &&
		before[before.length - 1 - tail] === after[after.length - 1 - tail]
	) {
		tail++;
	}
	let shift = after.length - before.length;
	let changedEnd = after.length - tail;
	let moved = (line: number): number | undefined => {
		if (line <= head) return line;
		if (line > before.length - tail) return line + shift;
		return line <= changedEnd ? line : undefined;
	};
	let attributes = { ...next.attributes };
	let changed = false;
	for (let name of marks) {
		let lines = markedLines(previous, name);
		if (lines.length === 0) continue;
		let kept = lines.map(moved).filter((line) => line !== undefined);
		changed = true;
		if (kept.length > 0) attributes[name] = kept;
		else delete attributes[name];
	}
	return changed ? { ...next, attributes } : next;
}

/**
 * @returns `next` with the marks of the code block at the caret before the edit moved to
 * follow its lines, for an extension's `filter`; any other edit passes through unchanged
 */
export function followLineMarks(
	next: EditorState,
	previous: EditorState,
	marks: readonly string[],
): EditorState {
	let path = previous.selection.focus.path;
	let before = nodeAt(previous.document, path);
	let after = nodeAt(next.document, path);
	if (before?.type !== "code" || after?.type !== "code" || before === after) return next;
	if (before.content === after.content) return next;
	let followed = followLines(before, after, marks);
	if (followed === after) return next;
	return { ...next, document: replaceAt(next.document, path, [followed]) };
}
