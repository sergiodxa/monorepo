/**
 * The editor's whole state: a document, a selection written as node paths and offsets,
 * and the marks the next typed text takes. Every editing function takes one and returns
 * the next, so an edit is a value a test compares and an undo stack keeps.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Markdown } from "@sdxc/markdown";

import type { Mark, Run } from "./runs.js";
import type { Leaf, Path, Textblock } from "./tree.js";

import { normalize } from "./normalize.js";
import { runsLength, runsOf } from "./runs.js";
import { comparePaths, nodeAt, samePath, stripPositions, textblocks } from "./tree.js";

/**
 * A caret position: the path of a textblock and a character offset into its text, where
 * an inline atom such as an image or a hard break counts as one character.
 */
export interface Point {
	path: Path;
	offset: number;
}

/** Where a selection started and where it ends now; the two are equal for a caret. */
export interface Selection {
	anchor: Point;
	focus: Point;
}

/** Everything an edit reads and returns. */
export interface EditorState {
	document: Markdown.Document;
	selection: Selection;
	/**
	 * The marks the next typed text takes in place of those around the caret, set when a
	 * format command runs on a caret; `null` once the caret moves or text is typed.
	 */
	marks: Mark[] | null;
}

/**
 * Starts an editor on a document, dropping its source positions and putting it into
 * normal form, with the caret at the start unless `selection` names another place.
 *
 * @example createState(Markdown.parse(source).data.document)
 */
export function createState(document: Markdown.Document, selection?: Selection): EditorState {
	let normalized = normalize(stripPositions(document), true);
	let first = textblocks(normalized)[0] as Leaf;
	let caret = { path: first.path, offset: 0 };
	return {
		document: normalized,
		selection: clampSelection(normalized, selection ?? { anchor: caret, focus: caret }),
		marks: null,
	};
}

/** @returns A caret selection at `point` */
export function caret(point: Point): Selection {
	return { anchor: point, focus: point };
}

/** @returns Whether the selection is a caret */
export function isCollapsed(selection: Selection): boolean {
	return comparePoints(selection.anchor, selection.focus) === 0;
}

/** @returns A negative number when `a` comes first in document order */
export function comparePoints(a: Point, b: Point): number {
	return comparePaths(a.path, b.path) || a.offset - b.offset;
}

/** @returns The selection's two ends in document order */
export function ordered(selection: Selection): [from: Point, to: Point] {
	return comparePoints(selection.anchor, selection.focus) <= 0
		? [selection.anchor, selection.focus]
		: [selection.focus, selection.anchor];
}

/** @returns The textblock at `path`, or `undefined` when something else stands there */
export function textblockAt(document: Markdown.Document, path: Path): Textblock | undefined {
	let node = nodeAt(document, path);
	if (node && (node.type === "paragraph" || node.type === "heading" || node.type === "code")) {
		return node;
	}
	return undefined;
}

/** @returns The runs of the textblock at `path`, empty when there is none */
export function runsAt(document: Markdown.Document, path: Path): Run[] {
	let block = textblockAt(document, path);
	return block ? runsOf(block) : [];
}

/** @returns The position of `path` among the document's textblocks, or -1 */
export function textblockIndex(document: Markdown.Document, path: Path): number {
	return textblocks(document).findIndex((leaf) => samePath(leaf.path, path));
}

/**
 * Moves each end of a selection onto a textblock that exists, with an offset inside it,
 * so a selection carried across a structural change always names a real place.
 */
export function clampSelection(document: Markdown.Document, selection: Selection): Selection {
	return {
		anchor: clampPoint(document, selection.anchor),
		focus: clampPoint(document, selection.focus),
	};
}

/** The nearest real caret position to `point`. */
function clampPoint(document: Markdown.Document, point: Point): Point {
	let block = textblockAt(document, point.path);
	if (block) {
		let length = runsLength(runsOf(block));
		return { path: point.path, offset: Math.max(0, Math.min(point.offset, length)) };
	}
	let all = textblocks(document);
	let after = all.find((leaf) => comparePaths(leaf.path, point.path) >= 0);
	let target = after ?? (all.at(-1) as Leaf);
	return { path: target.path, offset: after ? 0 : runsLength(runsOf(target.node as Textblock)) };
}

/**
 * Ends an edit: normalizes the document and carries the selection across by textblock
 * index, which normalization leaves unchanged.
 *
 * @param document - The document the edit produced
 * @param selection - The selection, its paths valid in `document`
 * @param marks - The marks the next typed text takes, when the edit set them
 */
export function settle(
	document: Markdown.Document,
	selection: Selection,
	marks: Mark[] | null = null,
): EditorState {
	let anchorIndex = textblockIndex(document, selection.anchor.path);
	let focusIndex = textblockIndex(document, selection.focus.path);
	let normalized = normalize(document);
	let blocks = textblocks(normalized);
	let remap = (point: Point, index: number): Point => {
		let leaf = blocks[index];
		return leaf ? { path: leaf.path, offset: point.offset } : point;
	};
	return {
		document: normalized,
		selection: clampSelection(normalized, {
			anchor: remap(selection.anchor, anchorIndex),
			focus: remap(selection.focus, focusIndex),
		}),
		marks,
	};
}

/**
 * @returns The point at the start of the n-th textblock of `document`, which is how an edit
 * that reshapes the tree names where the caret goes
 */
export function pointAtTextblock(document: Markdown.Document, index: number, offset = 0): Point {
	let leaf = textblocks(document)[index];
	if (!leaf) throw new RangeError(`The document has no textblock ${index}`);
	return { path: leaf.path, offset };
}
