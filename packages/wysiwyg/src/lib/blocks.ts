/**
 * Whole top-level blocks as units: the range a selection covers, removing a range and moving
 * it, and the Markdown it copies as. Block selection and block handles are built on these, and
 * each returns the next state like every other editing function.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Markdown } from "@sdxc/markdown";

import type { EditorState, Selection } from "./state.js";

import { segmentable } from "./edit.js";
import { ordered, pointAtTextblock, runsAt, settle } from "./state.js";
import { countTextblocks, NO_POSITION } from "./tree.js";

/** A run of top-level blocks, `from` and `to` both included, `from` never after `to`. */
export interface BlockRange {
	from: number;
	to: number;
}

/** Selected blocks: their range, and the block selecting started from and the one it reached. */
export interface BlockSelection extends BlockRange {
	anchor: number;
	focus: number;
}

/** @returns The top-level blocks a text selection touches */
export function blocksOfSelection(selection: Selection): BlockRange {
	let [from, to] = ordered(selection);
	return { from: from.path[0] ?? 0, to: to.path[0] ?? 0 };
}

/**
 * @returns A text selection from the start of the first textblock in `range` to the end of
 * the last, so a command run on selected blocks formats all of them; `undefined` when the
 * range holds no text, as a lone divider does
 */
export function selectionOverBlocks(state: EditorState, range: BlockRange): Selection | undefined {
	let children = state.document.children;
	let first = countTextblocks(children.slice(0, range.from));
	let last = countTextblocks(children.slice(0, range.to + 1)) - 1;
	if (last < first) return undefined;
	let anchor = pointAtTextblock(state.document, first);
	let end = pointAtTextblock(state.document, last);
	let length = segmentable(runsAt(state.document, end.path)).length;
	return { anchor, focus: { path: end.path, offset: length } };
}

/** Removes the blocks in `range`, leaving the caret at the start of what now stands there. */
export function removeBlocks(state: EditorState, range: BlockRange): EditorState {
	let children = state.document.children;
	let next = [...children.slice(0, range.from), ...children.slice(range.to + 1)];
	let settled = settle({ ...state.document, children: next }, state.selection);
	let total = countTextblocks(settled.document.children);
	let index = Math.min(countTextblocks(children.slice(0, range.from)), total - 1);
	let point = pointAtTextblock(settled.document, index);
	return { ...settled, selection: { anchor: point, focus: point } };
}

/**
 * Moves the blocks in `range` so they stand before the block at `target`, an index into the
 * blocks as they are now; `target` past the last block moves them to the end.
 *
 * @returns The state, and where the moved blocks are now
 */
export function moveBlocks(
	state: EditorState,
	range: BlockRange,
	target: number,
): { state: EditorState; range: BlockRange } {
	let children = state.document.children;
	let moving = children.slice(range.from, range.to + 1);
	if (target >= range.from && target <= range.to + 1) return { state, range };
	let rest = [...children.slice(0, range.from), ...children.slice(range.to + 1)];
	let at = target > range.to ? target - moving.length : target;
	let next = [...rest.slice(0, at), ...moving, ...rest.slice(at)];
	let moved = { from: at, to: at + moving.length - 1 };
	let placed = { ...state, document: { ...state.document, children: next } };
	let settled = settle(placed.document, selectionOverBlocks(placed, moved) ?? state.selection);
	return { state: settled, range: moved };
}

/** @returns The blocks in `range` written as Markdown, as copying them puts on the clipboard */
export function blocksMarkdown(state: EditorState, range: BlockRange): string {
	let children = state.document.children.slice(range.from, range.to + 1);
	let written = Markdown.stringify({ type: "document", children, position: NO_POSITION });
	return written.status === "success" ? written.data : "";
}
