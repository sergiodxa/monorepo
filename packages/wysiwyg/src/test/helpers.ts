/**
 * Builds editor states from Markdown source and reads them back as Markdown, so a test
 * states an edit as the text before and after it. A `|` marks the caret, and `«` `»` mark
 * a selection's anchor and focus.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Markdown } from "@sdxc/markdown";

import type { EditorState, Point } from "../index.js";

import { createState } from "../index.js";
import { replaceRange } from "../lib/edit.js";
import { runsOf } from "../lib/runs.js";
import { replaceAt, textblocks } from "../lib/tree.js";

/** The selection markers, each read as the end of the selection it names. */
const MARKERS: Record<string, "caret" | "anchor" | "focus"> = {
	"|": "caret",
	"«": "anchor",
	"»": "focus",
};

/**
 * Parses `source` with its markers removed, placing the selection where they stood. The
 * markers sit in text, so the source parses to the same structure with or without them.
 *
 * @param source - Markdown with `|` for a caret, or `«` and `»` around a selection
 * @param options - Parse options, such as the tags the source uses
 */
export function stateOf(source: string, options: Markdown.Options = {}): EditorState {
	let clean = Markdown.parse(source.replace(/[|«»]/g, ""), options);
	let marked = Markdown.parse(source, options);
	if (clean.status !== "success") throw clean.error;
	if (marked.status !== "success") throw marked.error;
	let found: Partial<Record<"caret" | "anchor" | "focus", Point>> = {};
	for (let leaf of textblocks(createState(marked.data.document).document)) {
		let offset = 0;
		for (let run of runsOf(leaf.node as Parameters<typeof runsOf>[0])) {
			if (run.kind === "atom") {
				offset += 1;
				continue;
			}
			for (let character of run.text) {
				let marker = MARKERS[character];
				if (marker) found[marker] = { path: leaf.path, offset };
				else offset += character.length;
			}
		}
	}
	let anchor = found.anchor ?? found.caret;
	let focus = found.focus ?? found.caret;
	if (!anchor || !focus)
		throw new Error(`No caret or selection marked in ${JSON.stringify(source)}`);
	return { ...createState(clean.data.document), selection: { anchor, focus } };
}

/** @returns The top-level blocks `source` parses to, as Markdown pasted into an editor reads */
export function blocksOf(source: string): Markdown.Block[] {
	return createState(unwrapParse(source)).document.children;
}

/** @returns The document `source` parses to, failing the test when it does not parse */
function unwrapParse(source: string): Markdown.Document {
	let parsed = Markdown.parse(source);
	if (parsed.status !== "success") throw parsed.error;
	return parsed.data.document;
}

/** @returns The state's document written as Markdown */
export function markdownOf(state: EditorState): string {
	let written = Markdown.stringify(state.document);
	if (written.status !== "success") throw written.error;
	return written.data;
}

/** @returns The state written as Markdown with its selection marked the way {@link stateOf} reads it */
export function marked(state: EditorState): string {
	let { anchor, focus } = state.selection;
	let same = anchor.path.join(".") === focus.path.join(".") && anchor.offset === focus.offset;
	let points: Array<[Point, string]> = same
		? [[focus, "|"]]
		: [
				[anchor, "«"],
				[focus, "»"],
			];
	let document = state.document;
	for (let [point, marker] of [...points].sort((a, b) => compare(b[0], a[0]))) {
		document = insertMarker(document, point, marker);
	}
	return markdownOf({ ...state, document });
}

/** Orders points by document position, so markers go in from the last one back. */
function compare(a: Point, b: Point): number {
	let length = Math.min(a.path.length, b.path.length);
	for (let index = 0; index < length; index++) {
		let difference = (a.path[index] as number) - (b.path[index] as number);
		if (difference !== 0) return difference;
	}
	return a.path.length - b.path.length || a.offset - b.offset;
}

/** Writes `marker` into the textblock at `point` as an unmarked character. */
function insertMarker(
	document: Markdown.Document,
	point: Point,
	marker: string,
): Markdown.Document {
	let state = createState(document, { anchor: point, focus: point });
	let block = textblocks(state.document).find(
		(leaf) => leaf.path.join(".") === point.path.join("."),
	);
	if (block?.node.type === "code") {
		let content = block.node.content;
		return replaceCode(
			document,
			point,
			content.slice(0, point.offset) + marker + content.slice(point.offset),
		);
	}
	return insertRaw(state, marker).document;
}

/** Replaces a code block's content outright, since a code block has no marks to keep. */
function replaceCode(
	document: Markdown.Document,
	point: Point,
	content: string,
): Markdown.Document {
	let node = textblocks(document).find(
		(leaf) => leaf.path.join(".") === point.path.join("."),
	)?.node;
	return replaceAt(document, point.path, [{ ...(node as Markdown.Code), content }]);
}

/** Inserts `text` at the caret with no marks, so a marker never lands inside a format's delimiters. */
function insertRaw(state: EditorState, text: string): EditorState {
	let point = state.selection.focus;
	let replaced = replaceRange(state.document, point, point, [{ kind: "text", text, marks: [] }]);
	return { ...state, document: replaced.document };
}
