/**
 * Patches between the documents real edits produce: each must turn the document before into
 * the one after, its inverse must turn it back, and a typed character must be one splice.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Markdown } from "@sdxc/markdown";

import { describe, expect, test } from "vitest";

import type { EditorState, Patch } from "../index.js";

import {
	applyPatch,
	deleteBackward,
	diff,
	insertParagraph,
	insertText,
	invert,
	mapSelection,
	setBlockType,
	setLink,
	toggleBlockquote,
	toggleList,
	toggleMark,
	transform,
} from "../index.js";
import { marked, stateOf } from "../test/helpers.js";

import { NO_POSITION } from "./tree.js";

/** Edits from the editing functions, each from a source with its selection marked. */
const EDITS: [string, string, (state: EditorState) => EditorState][] = [
	["types a letter", "Hel|lo", (state) => insertText(state, "x")],
	["splits a paragraph", "one|two", insertParagraph],
	["joins two paragraphs", "one\n\n|two", deleteBackward],
	["bolds a range", "a «bc» d", (state) => toggleMark(state, "strong")],
	["makes a heading", "Ti|tle", (state) => setBlockType(state, { type: "heading", level: 2 })],
	["makes a list", "a|\n\nb", (state) => toggleList(state, "bullet")],
	["quotes", "a|", toggleBlockquote],
	["links", "go «here»", (state) => setLink(state, "https://example.com")],
];

describe("diff", () => {
	test.each(EDITS)(
		"%s: the patch turns the document before into the one after",
		(_name, source, edit) => {
			let before = stateOf(source);
			let after = edit(before);
			let patch = diff(before.document, after.document);
			expect(applyPatch(before.document, patch)).toEqual(after.document);
		},
	);

	test.each(EDITS)("%s: the inverse turns it back", (_name, source, edit) => {
		let before = stateOf(source);
		let after = edit(before);
		let patch = diff(before.document, after.document);
		expect(applyPatch(after.document, invert(before.document, patch))).toEqual(before.document);
	});

	test("a typed letter is one splice into its text", () => {
		let before = stateOf("one\n\nHel|lo");
		let after = insertText(before, "x");
		expect(diff(before.document, after.document)).toEqual([
			{ op: "splice", path: "/children/1/children/0/value", offset: 3, remove: 0, insert: "x" },
		]);
	});

	test("making a heading changes the type and adds the level, leaving its text alone", () => {
		let before = stateOf("Ti|tle");
		let after = setBlockType(before, { type: "heading", level: 2 });
		let patch = diff(before.document, after.document);
		expect(patch).toEqual([
			{ op: "replace", path: "/children/0/type", value: "heading" },
			{ op: "add", path: "/children/0/level", value: 2 },
		]);
	});

	test("an unchanged document has an empty patch", () => {
		let state = stateOf("a|");
		expect(diff(state.document, state.document)).toEqual([]);
	});
});

describe("applyPatch", () => {
	test("shares every subtree the patch does not touch", () => {
		let before = stateOf("one\n\ntw|o");
		let after = applyPatch(
			before.document,
			diff(before.document, insertText(before, "x").document),
		);
		expect(after.children[0]).toBe(before.document.children[0]);
	});

	test("rejects a path that leads nowhere", () => {
		let state = stateOf("a|");
		expect(() =>
			applyPatch(state.document, [{ op: "remove", path: "/children/4/children/0" }]),
		).toThrow(RangeError);
	});
});

/** @returns The patch an edit makes to `source` */
function patchOf(source: string, edit: (state: EditorState) => EditorState): Patch {
	let state = stateOf(source);
	return diff(state.document, edit(state).document);
}

describe("transform", () => {
	/**
	 * Two people edit the same source at once: `first` is applied, then `second` rewritten
	 * over it, as an authority orders them.
	 */
	function both(source: string, first: Patch, second: Patch): string {
		let start = stateOf(`|${source}`);
		let document = applyPatch(start.document, first);
		document = applyPatch(document, transform(second, first));
		return marked({ ...start, document });
	}

	test("text typed in two places keeps both", () => {
		let first = patchOf("ab|cd", (state) => insertText(state, "1"));
		let second = patchOf("abc|d", (state) => insertText(state, "2"));
		expect(both("abcd", first, second)).toBe("|ab1c2d\n");
	});

	test("text typed at one place lands in the order the edits were applied", () => {
		let first = patchOf("ab|", (state) => insertText(state, "1"));
		let second = patchOf("ab|", (state) => insertText(state, "2"));
		expect(both("ab", first, second)).toBe("|ab12\n");
	});

	test("an edit to a later block follows it past a block added before", () => {
		let first = patchOf("one|\n\ntwo", insertParagraph);
		let second = patchOf("one\n\ntw|o", (state) => insertText(state, "!"));
		expect(both("one\n\ntwo", first, second)).toBe("|one\n\ntw!o\n");
	});

	/** @returns A paragraph holding `text`, to add by hand */
	function paragraph(text: string): Markdown.Paragraph {
		return {
			type: "paragraph",
			attributes: {},
			children: [{ type: "text", value: text, position: NO_POSITION }],
			position: NO_POSITION,
		};
	}

	test("each edit in a patch of several follows the ones before it", () => {
		let first: Patch = [{ op: "add", path: "/children/1", value: paragraph("mid") }];
		let second: Patch = [
			{ op: "remove", path: "/children/0" },
			{ op: "splice", path: "/children/0/children/0/value", offset: 0, remove: 0, insert: "y" },
		];
		expect(both("one\n\ntwo", first, second)).toBe("|mid\n\nytwo\n");
	});

	test("a block added where someone else added one, then typed in, keeps the typing", () => {
		let first: Patch = [{ op: "add", path: "/children/1", value: paragraph("other") }];
		let second: Patch = [
			{ op: "add", path: "/children/1", value: paragraph("new") },
			{ op: "splice", path: "/children/1/children/0/value", offset: 3, remove: 0, insert: "!" },
		];
		expect(both("a\n\nb", first, second)).toBe("|a\n\nother\n\nnew!\n\nb\n");
	});

	test("an edit inside a block someone removed is dropped", () => {
		let first: Patch = [{ op: "remove", path: "/children/1" }];
		let second = patchOf("one\n\ntw|o", (state) => insertText(state, "!"));
		expect(transform(second, first)).toEqual([]);
	});

	test("deleting text someone else already deleted removes only what is left", () => {
		let first = patchOf("a«bc»d", deleteBackward);
		let second = patchOf("ab«cd»", deleteBackward);
		expect(both("abcd", first, second)).toBe("|a\n");
	});
});

describe("mapSelection", () => {
	test("keeps the caret on its letter when text is typed before it", () => {
		let state = stateOf("abc|d");
		let patch = patchOf("a|bcd", (next) => insertText(next, "XY"));
		let document = applyPatch(state.document, patch);
		let selection = mapSelection(state.selection, state.document, patch, document);
		expect(marked({ ...state, document, selection })).toBe("aXYbc|d\n");
	});

	test("follows its block when one is added before it", () => {
		let state = stateOf("one\n\ntw|o");
		let patch = patchOf("on|e\n\ntwo", insertParagraph);
		let document = applyPatch(state.document, patch);
		let selection = mapSelection(state.selection, state.document, patch, document);
		expect(marked({ ...state, document, selection })).toBe("on\n\ne\n\ntw|o\n");
	});

	test("lands on a block left when its own is removed", () => {
		let state = stateOf("one\n\ntw|o");
		let patch: Patch = [{ op: "remove", path: "/children/1" }];
		let document = applyPatch(state.document, patch);
		let selection = mapSelection(state.selection, state.document, patch, document);
		expect(selection.focus.path).toEqual([0]);
	});
});
