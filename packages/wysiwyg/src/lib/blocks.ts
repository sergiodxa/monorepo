/**
 * Whole top-level blocks as units: the range a selection covers, removing a range and moving
 * it, and what it copies as: the blocks as JSON for another editor, and their plain text. Block selection and block handles are built on these, and
 * each returns the next state like every other editing function.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Markdown } from "@sdxc/markdown";

import type { EditorState, Point, Selection } from "./state.js";
import type { Path } from "./tree.js";

import { segmentable } from "./edit.js";
import { runsOf, sliceRuns, withRuns } from "./runs.js";
import { ordered, pointAtTextblock, runsAt, settle } from "./state.js";
import {
	comparePaths,
	countTextblocks,
	holdsBlocks,
	isContainer,
	isTextblock,
	samePath,
	stripPositions,
} from "./tree.js";

/**
 * The clipboard type copied blocks travel under as JSON, which an editor pastes back without
 * loss; other apps read the `text/plain` and `text/html` written beside it.
 */
export const BLOCKS_MIME_TYPE = "application/x-wysiwyg-blocks+json";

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

/**
 * The part of the document a text selection covers, as blocks: the first and last textblocks
 * cut at the selection's ends, the lists, items and quotes around them kept, so pasting it
 * back writes the same formatting, pills and structure.
 *
 * @example data.setData(BLOCKS_MIME_TYPE, blocksJSON(state, selectedContent(state)))
 */
export function selectedContent(state: EditorState): Markdown.Block[] {
	let [from, to] = ordered(state.selection);
	return sliceBlocks(state.document.children, [], from, to);
}

/** The blocks under `blocks`, whose parent sits at `parentPath`, that lie between two points. */
function sliceBlocks(
	blocks: readonly Markdown.Block[],
	parentPath: Path,
	from: Point,
	to: Point,
): Markdown.Block[] {
	let sliced: Markdown.Block[] = [];
	for (let [index, block] of blocks.entries()) {
		let path = [...parentPath, index];
		if (comparePaths(path, from.path) < 0 && !startsWith(from.path, path)) continue;
		if (comparePaths(path, to.path) > 0) continue;
		if (isTextblock(block)) {
			let start = samePath(path, from.path) ? from.offset : 0;
			let end = samePath(path, to.path) ? to.offset : undefined;
			sliced.push(withRuns(block, sliceRuns(runsOf(block), start, end)));
		} else if (isContainer(block)) {
			let children = sliceBlocks(block.children, path, from, to);
			if (children.length > 0) sliced.push({ ...block, children } as Markdown.Block);
		} else {
			sliced.push(block);
		}
	}
	return sliced;
}

/** @returns Whether `path` runs through `ancestor`, the way a block's path runs through its list's */
function startsWith(path: Path, ancestor: Path): boolean {
	return ancestor.length <= path.length && ancestor.every((value, index) => value === path[index]);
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

/** @returns The blocks in `range`, or the blocks given, as JSON for {@link BLOCKS_MIME_TYPE}, positions left out */
export function blocksJSON(
	state: EditorState,
	range: BlockRange | readonly Markdown.Block[],
): string {
	let children = "from" in range ? state.document.children.slice(range.from, range.to + 1) : range;
	return JSON.stringify(children, (key, value: unknown) =>
		key === "position" ? undefined : value,
	);
}

/**
 * Reads blocks copied under {@link BLOCKS_MIME_TYPE}. Another page can write that type too,
 * so anything other than a list of nodes reads as no blocks and the paste falls back.
 */
export function readBlocksJSON(json: string): Markdown.Block[] {
	let parsed: unknown;
	try {
		parsed = JSON.parse(json);
	} catch {
		return [];
	}
	if (!Array.isArray(parsed)) return [];
	let isNode = (value: unknown) =>
		typeof value === "object" && value !== null && typeof Reflect.get(value, "type") === "string";
	return parsed.every(isNode)
		? (parsed as Markdown.Block[]).map((each) => stripPositions(each))
		: [];
}

/**
 * The text a reader sees in `blocks`: blocks a blank line apart, list items and table rows a
 * line apart, cells a tab apart, line breaks kept and inline formatting dropped.
 */
export function blocksText(blocks: readonly Markdown.Block[]): string {
	return blocks
		.map((block) => blockText(block))
		.filter((text) => text !== "")
		.join("\n\n");
}

/** One block's text, as {@link blocksText} joins them. */
function blockText(block: Markdown.Block): string {
	switch (block.type) {
		case "code":
			return block.content.replace(/\n$/, "");
		case "html":
			return block.value;
		case "comment":
		case "thematicBreak":
			return "";
		case "list":
			return block.children.map((item) => blocksText(item.children)).join("\n");
		case "table":
			return block.children
				.map((row) => row.children.map((cell) => inlineText(cell.children)).join("\t"))
				.join("\n");
		default: {
			let children: readonly Markdown.Node[] = block.children;
			return holdsBlocks(children)
				? blocksText(children as Markdown.Block[])
				: inlineText(children as Markdown.Inline[]);
		}
	}
}

/** The text of inline nodes, a line break kept as a newline. */
function inlineText(nodes: readonly Markdown.Inline[]): string {
	return nodes
		.map((node) => {
			switch (node.type) {
				case "text":
				case "inlineCode":
				case "inlineHtml":
					return node.value;
				case "softBreak":
				case "hardBreak":
					return "\n";
				case "crossReference":
					return node.written;
				case "variable":
				case "comment":
				case "footnoteReference":
					return "";
				default:
					return inlineText(node.children as Markdown.Inline[]);
			}
		})
		.join("");
}
