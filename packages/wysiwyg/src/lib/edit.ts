/**
 * The text editing functions: typing, deleting, splitting a block and lifting one out of
 * a list or quote. Each takes a state and returns the next, the selection included, so
 * the view only maps browser input onto them and draws what they return.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Markdown } from "@sdxc/markdown";

import type { Run } from "./runs.js";
import type { EditorState, Point } from "./state.js";
import type { Path, Textblock } from "./tree.js";

import {
	marksAt,
	plainText,
	runsFromPlainText,
	runsLength,
	runsOf,
	sliceRuns,
	withRuns,
} from "./runs.js";
import {
	caret,
	isCollapsed,
	ordered,
	pointAtTextblock,
	runsAt,
	settle,
	textblockAt,
	textblockIndex,
} from "./state.js";
import {
	emptyParagraph,
	isTextblock,
	isWrapper,
	leaves,
	NO_POSITION,
	nodeAt,
	replaceAt,
	samePath,
} from "./tree.js";

/** What a range replacement leaves behind: the document and the textblock and offset the caret lands on. */
interface Replaced {
	document: Markdown.Document;
	index: number;
	offset: number;
}

/**
 * Replaces everything between two points with `inserted`, joining the text after `to` onto
 * the block `from` stands in and removing every block in between, islands included.
 */
export function replaceRange(
	document: Markdown.Document,
	from: Point,
	to: Point,
	inserted: Run[],
): Replaced {
	let all = leaves(document);
	let first = all.findIndex((leaf) => samePath(leaf.path, from.path));
	let last = all.findIndex((leaf) => samePath(leaf.path, to.path));
	let start = textblockAt(document, from.path) as Textblock;
	let end = textblockAt(document, to.path) as Textblock;
	let merged = [
		...sliceRuns(runsOf(start), 0, from.offset),
		...inserted,
		...sliceRuns(runsOf(end), to.offset),
	];
	let next = replaceAt(document, from.path, [withRuns(start, merged)]);
	for (let index = last; index > first; index--) {
		next = replaceAt(next, all[index]?.path as Path, []);
	}
	let length = start.type === "code" ? plainText(inserted).length : runsLength(inserted);
	return {
		document: next,
		index: textblockIndex(next, from.path),
		offset: from.offset + length,
	};
}

/** @returns The state after `replaced`, with a caret where it says */
function caretAfter(replaced: Replaced): EditorState {
	return settle(
		replaced.document,
		caret(pointAtTextblock(replaced.document, replaced.index, replaced.offset)),
	);
}

/**
 * Types `text` over the selection. It takes the marks set by a format command on this
 * caret, or else those of the text before it; a newline becomes a hard break in prose.
 *
 * @example insertText(state, "hello")
 */
export function insertText(state: EditorState, text: string): EditorState {
	let [from, to] = ordered(state.selection);
	let block = textblockAt(state.document, from.path);
	let marks =
		block?.type === "code"
			? []
			: (state.marks ?? marksAt(runsAt(state.document, from.path), from.offset));
	let inserted: Run[] =
		block?.type === "code" ? [{ kind: "text", text, marks: [] }] : runsFromPlainText(text, marks);
	return caretAfter(replaceRange(state.document, from, to, inserted));
}

/**
 * Puts one inline node over the selection as an atom: a mention pill, a sprite emoji, an
 * image. It takes the marks text typed there would, except code, and the caret lands after
 * it. A code block holds only text, so there the state comes back unchanged.
 *
 * @example insertInline(state, { type: "tag", name: "mention", attributes: { handle: "ada" }, children: [], position })
 */
export function insertInline(state: EditorState, node: Markdown.Inline): EditorState {
	let [from, to] = ordered(state.selection);
	if (textblockAt(state.document, from.path)?.type === "code") return state;
	let marks = state.marks ?? marksAt(runsAt(state.document, from.path), from.offset);
	let atom: Run = {
		kind: "atom",
		node,
		marks: marks.filter((mark) => mark.type !== "code"),
	};
	return caretAfter(replaceRange(state.document, from, to, [atom]));
}

/** Removes the selected content, joining the blocks at either end. A caret is left as it is. */
export function deleteSelection(state: EditorState): EditorState {
	if (isCollapsed(state.selection)) return state;
	let [from, to] = ordered(state.selection);
	return caretAfter(replaceRange(state.document, from, to, []));
}

/**
 * Deletes the selection, or the character before the caret. At the start of a block it
 * turns a heading or code block into a paragraph, lifts a list item or quoted paragraph
 * out, and otherwise joins the block onto the one before.
 */
export function deleteBackward(state: EditorState): EditorState {
	if (!isCollapsed(state.selection)) return deleteSelection(state);
	let point = state.selection.focus;
	let runs = runsAt(state.document, point.path);
	if (point.offset > 0) {
		let from = { path: point.path, offset: previousBoundary(runs, point.offset) };
		return caretAfter(replaceRange(state.document, from, point, []));
	}
	let block = textblockAt(state.document, point.path) as Textblock;
	if (block.type !== "paragraph") {
		return settle(replaceAt(state.document, point.path, [toParagraph(block)]), caret(point));
	}
	if (canLift(state.document, point.path)) return liftAt(state, point.path);
	let all = leaves(state.document);
	let index = all.findIndex((leaf) => samePath(leaf.path, point.path));
	let previous = all[index - 1];
	if (!previous) return state;
	if (isTextblock(previous.node)) {
		let end = { path: previous.path, offset: runsLength(runsOf(previous.node)) };
		return caretAfter(replaceRange(state.document, end, point, []));
	}
	let current = textblockIndex(state.document, point.path);
	let next = replaceAt(state.document, previous.path, []);
	return settle(next, caret(pointAtTextblock(next, current)));
}

/**
 * Deletes the selection, or the character after the caret. At the end of a block it joins
 * the next block on, or removes the island that follows.
 */
export function deleteForward(state: EditorState): EditorState {
	if (!isCollapsed(state.selection)) return deleteSelection(state);
	let point = state.selection.focus;
	let runs = runsAt(state.document, point.path);
	let length = runsLength(runs);
	if (point.offset < length) {
		let to = { path: point.path, offset: nextBoundary(runs, point.offset) };
		return caretAfter(replaceRange(state.document, point, to, []));
	}
	let all = leaves(state.document);
	let index = all.findIndex((leaf) => samePath(leaf.path, point.path));
	let following = all[index + 1];
	if (!following) return state;
	if (isTextblock(following.node)) {
		return caretAfter(replaceRange(state.document, point, { path: following.path, offset: 0 }, []));
	}
	let next = replaceAt(state.document, following.path, []);
	return settle(next, state.selection);
}

/**
 * Splits the block at the caret, as Enter does. In a list item it starts the next item;
 * in an empty item or the empty last paragraph of a quote it leaves the list or quote;
 * in a code block it inserts a newline.
 */
export function insertParagraph(state: EditorState): EditorState {
	let cleared = deleteSelection(state);
	let point = cleared.selection.focus;
	let document = cleared.document;
	let block = textblockAt(document, point.path) as Textblock;
	if (block.type === "code") return insertText(cleared, "\n");
	let runs = runsOf(block);
	let parentPath = point.path.slice(0, -1);
	let parent = nodeAt(document, parentPath) as Markdown.Node;
	let position = point.path.at(-1) as number;
	if (runs.length === 0 && parent.type === "listItem" && parent.children.length === 1) {
		return liftAt(cleared, point.path);
	}
	if (runs.length === 0 && isWrapper(parent) && position === parent.children.length - 1) {
		return liftAt(cleared, point.path);
	}
	let head = sliceRuns(runs, 0, point.offset);
	let tail = sliceRuns(runs, point.offset);
	let left: Markdown.Block =
		head.length === 0 && block.type === "heading" ? emptyParagraph() : withRuns(block, head);
	let right: Markdown.Block =
		tail.length === 0 && block.type === "heading" ? emptyParagraph() : withRuns(block, tail);
	let index = textblockIndex(document, point.path);
	let next =
		parent.type === "listItem" && position === 0
			? replaceAt(document, parentPath, splitItem(parent, left, right))
			: replaceAt(document, point.path, [left, right]);
	return settle(next, caret(pointAtTextblock(next, index + 1)));
}

/**
 * The two items a split list item becomes: the first keeps what came before the caret,
 * the second takes the rest along with any nested blocks, and starts unchecked.
 */
function splitItem(
	item: Markdown.ListItem,
	left: Markdown.Block,
	right: Markdown.Block,
): Markdown.ListItem[] {
	let second: Markdown.ListItem = {
		type: "listItem",
		attributes: {},
		children: [right, ...item.children.slice(1)],
		position: NO_POSITION,
	};
	if (item.checked !== undefined) second.checked = false;
	return [{ ...item, children: [left] }, second];
}

/** Inserts a hard break, as Shift+Enter does; a code block takes a newline instead. */
export function insertLineBreak(state: EditorState): EditorState {
	let [from] = ordered(state.selection);
	if (textblockAt(state.document, from.path)?.type === "code") return insertText(state, "\n");
	return insertInline(state, { type: "hardBreak", position: NO_POSITION });
}

/** @returns Whether the textblock at `path` opens a list item, quote or alert it can be lifted out of */
function canLift(document: Markdown.Document, path: Path): boolean {
	if (path.length < 2 || path.at(-1) !== 0) return false;
	let parent = nodeAt(document, path.slice(0, -1));
	return parent?.type === "listItem" || isWrapper(parent);
}

/** Lifts the textblock at `path` out of its parent and keeps the caret in it. */
export function liftAt(state: EditorState, path: Path): EditorState {
	let index = textblockIndex(state.document, path);
	let offset = state.selection.focus.offset;
	let next = lift(state.document, path);
	return settle(next, caret(pointAtTextblock(next, index, offset)));
}

/**
 * Moves the textblock at `path` out of the list item, quote or alert holding it. A list
 * item's whole content moves and the list splits around it, renumbered; a quoted block
 * moves alone and the quote splits around it. Textblocks keep their order.
 */
export function lift(document: Markdown.Document, path: Path): Markdown.Document {
	let parentPath = path.slice(0, -1);
	let parent = nodeAt(document, parentPath);
	if (parent?.type === "listItem") {
		let listPath = parentPath.slice(0, -1);
		let list = nodeAt(document, listPath) as Markdown.List;
		let position = parentPath.at(-1) as number;
		let before = list.children.slice(0, position);
		let after = list.children.slice(position + 1);
		let replacement: Markdown.Block[] = [];
		if (before.length > 0) replacement.push({ ...list, children: before });
		replacement.push(...parent.children);
		if (after.length > 0) {
			let rest: Markdown.List = { ...list, children: after };
			if (list.ordered) rest.start = (list.start ?? 1) + position + 1;
			replacement.push(rest);
		}
		return replaceAt(document, listPath, replacement);
	}
	if (isWrapper(parent)) {
		let position = path.at(-1) as number;
		let before = parent.children.slice(0, position);
		let after = parent.children.slice(position + 1);
		let replacement: Markdown.Block[] = [];
		if (before.length > 0) replacement.push({ ...parent, children: before } as Markdown.Block);
		replacement.push(parent.children[position] as Markdown.Block);
		if (after.length > 0) replacement.push({ ...parent, children: after } as Markdown.Block);
		return replaceAt(document, parentPath, replacement);
	}
	return document;
}

/** @returns A paragraph with a textblock's content; a code block's lines become hard breaks */
export function toParagraph(block: Textblock): Markdown.Paragraph {
	let runs = block.type === "code" ? runsFromPlainText(plainText(runsOf(block))) : runsOf(block);
	return withRuns(
		{ type: "paragraph", attributes: block.attributes, children: [], position: NO_POSITION },
		runs,
	) as Markdown.Paragraph;
}

/** Splits text into user-perceived characters, so a delete removes a whole emoji or accented letter. */
const SEGMENTER = new Intl.Segmenter(undefined, { granularity: "grapheme" });

/** The text grapheme segmentation and composition read back, each atom as one object replacement character. */
export function segmentable(runs: Run[]): string {
	return runs.map((run) => (run.kind === "text" ? run.text : "￼")).join("");
}

/** @returns The offset of the grapheme boundary before `offset` */
export function previousBoundary(runs: Run[], offset: number): number {
	let boundary = 0;
	for (let segment of SEGMENTER.segment(segmentable(runs))) {
		if (segment.index >= offset) break;
		boundary = segment.index;
	}
	return boundary;
}

/** @returns The offset of the grapheme boundary after `offset` */
export function nextBoundary(runs: Run[], offset: number): number {
	for (let segment of SEGMENTER.segment(segmentable(runs))) {
		if (segment.index > offset) return segment.index;
	}
	return runsLength(runs);
}
