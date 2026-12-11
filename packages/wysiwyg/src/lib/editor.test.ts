/**
 * Two editors kept in step through their patches: each `change` from one is applied to the
 * other, which keeps its own caret, its own undo, and tells its listeners where the edit
 * came from.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Markdown } from "@sdxc/markdown";
import { describe, expect, test } from "vitest";

import type { EditorChangeEvent, EditorState, Extension } from "../index.js";

import { defaultExtensions, Editor, insertText } from "../index.js";
import { marked, stateOf } from "../test/helpers.js";

/** @returns An editor over `source`, its selection where the source marks it */
function editorOf(source: string): Editor {
	let editor = new Editor(stateOf(source).document);
	editor.run((state) => ({ ...state, selection: stateOf(source).selection }));
	return editor;
}

/** Sends every edit made in `from` to `to`, as a sync layer would. */
function link(from: Editor, to: Editor): void {
	from.addEventListener("change", (event) => {
		if (event.origin === undefined) to.apply(event.patch, { origin: "peer" });
	});
}

/** Types `text` into `editor`. */
function type(editor: Editor, text: string): void {
	editor.run((state) => insertText(state, text), "insertText");
}

describe("Editor.apply", () => {
	test("two linked editors end with the same document and keep their own carets", () => {
		let a = editorOf("|one\n\ntwo");
		let b = editorOf("one\n\ntw|o");
		link(a, b);
		link(b, a);
		type(a, "Hey ");
		type(b, "!");
		expect(marked(a.state)).toBe("Hey |one\n\ntw!o\n");
		expect(marked(b.state)).toBe("Hey one\n\ntw!|o\n");
	});

	test("reports the origin it was given, and none for its own edits", () => {
		let a = editorOf("|one");
		let b = editorOf("|one");
		link(a, b);
		let seen: (string | undefined)[] = [];
		b.addEventListener("change", (event: EditorChangeEvent) => seen.push(event.origin));
		type(a, "x");
		type(b, "y");
		expect(seen).toEqual(["peer", undefined]);
	});

	test("undo takes back only this editor's edits", () => {
		let a = editorOf("one|\n\ntwo");
		let b = editorOf("one\n\ntwo|");
		link(a, b);
		link(b, a);
		type(a, "!");
		type(b, "?");
		b.undo();
		expect(marked(a.state)).toBe("one!|\n\ntwo\n");
		expect(marked(b.state)).toBe("one!\n\ntwo|\n");
	});

	test("refuses a patch that names a place the document does not have", () => {
		let editor = editorOf("|one");
		expect(() => editor.apply([{ op: "remove", path: "/children/7" }])).toThrow(RangeError);
		expect(marked(editor.state)).toBe("|one\n");
	});
});

describe("filters", () => {
	/** A filter refusing any edit that leaves the document longer than `limit` characters. */
	function lengthLimit(limit: number): Extension {
		return {
			filter: (next) => (textLength(next) > limit ? null : next),
		};
	}

	/** @returns How many characters the state's textblocks hold */
	function textLength(state: EditorState): number {
		return state.document.children.reduce((total, block) => {
			let text = block.type === "paragraph" ? block.children : [];
			return (
				total + text.reduce((sum, node) => sum + (node.type === "text" ? node.value.length : 0), 0)
			);
		}, 0);
	}

	test("a refused edit leaves the state as it was, with nothing to undo", () => {
		let editor = new Editor(stateOf("ab|").document, {
			extensions: [...defaultExtensions(), lengthLimit(3)],
		});
		editor.run((state) => ({ ...state, selection: stateOf("ab|").selection }));
		type(editor, "c");
		type(editor, "d");
		expect(marked(editor.state)).toBe("abc|\n");
		editor.undo();
		expect(marked(editor.state)).toBe("ab|\n");
	});

	test("a filter may rewrite the edit, and the result is normalized", () => {
		let shout: Extension = {
			filter: (next) => ({ ...next, document: upper(next.document) }),
		};
		let editor = new Editor(stateOf("|").document, { extensions: [shout] });
		type(editor, "hi");
		expect(marked(editor.state)).toBe("HI|\n");
	});

	/** @returns `document` with every text node upper-cased */
	function upper(document: Markdown.Document): Markdown.Document {
		let children = document.children.map((block) =>
			block.type === "paragraph"
				? {
						...block,
						children: block.children.map((node) =>
							node.type === "text" ? { ...node, value: node.value.toUpperCase() } : node,
						),
					}
				: block,
		);
		return { ...document, children };
	}

	test("a patch made elsewhere is applied whatever the filters say", () => {
		let editor = new Editor(stateOf("|a").document, { extensions: [{ filter: () => null }] });
		editor.apply([
			{ op: "splice", path: "/children/0/children/0/value", offset: 0, remove: 0, insert: "x" },
		]);
		expect(marked(editor.state)).toBe("|xa\n");
	});
});

describe("Editor.clear, reset and isEmpty", () => {
	test("isEmpty holds for one empty paragraph only", () => {
		expect(editorOf("|").isEmpty).toBe(true);
		expect(editorOf("|a").isEmpty).toBe(false);
		expect(editorOf("# |").isEmpty).toBe(false);
		expect(editorOf("|\n\n---").isEmpty).toBe(false);
	});

	test("clear empties the document as one undo step with the caret in the empty paragraph", () => {
		let editor = editorOf("# Title\n\nbody|");
		let changes: string[] = [];
		editor.addEventListener("change", (event) => changes.push(event.patch.length ? "change" : ""));
		editor.clear();
		expect(editor.isEmpty).toBe(true);
		expect(marked(editor.state)).toBe("|\n");
		expect(changes).toEqual(["change"]);
		editor.undo();
		expect(Markdown.stringify(editor.state.document)).toEqual({
			status: "success",
			data: "# Title\n\nbody\n",
		});
	});

	test("reset loads another document with the caret at its start", () => {
		let editor = editorOf("old|");
		editor.reset(stateOf("new **draft**|").document);
		expect(marked(editor.state)).toBe("|new **draft**\n");
	});
});

describe("Editor.readOnly and disabled", () => {
	test("refuse commands, undo and block moves while patches, amend, clear and reset still land", () => {
		let editor = editorOf("one|\n\ntwo");
		let peer = editorOf("one\n\ntwo|");
		type(editor, "!");
		editor.readOnly = true;
		expect(editor.editable).toBe(false);
		type(editor, "?");
		editor.undo();
		editor.moveBlocks(2);
		expect(marked(editor.state)).toBe("one!|\n\ntwo\n");
		peer.addEventListener("change", (event) => editor.apply(event.patch, { origin: "peer" }));
		type(peer, "s");
		editor.amend((state) => insertText({ ...state, selection: stateOf("|").selection }, "x"));
		expect(marked(editor.state)).toBe("x|one!\n\ntwos\n");
		editor.readOnly = false;
		editor.disabled = true;
		type(editor, "?");
		expect(marked(editor.state)).toBe("x|one!\n\ntwos\n");
		editor.clear();
		expect(editor.isEmpty).toBe(true);
		editor.disabled = false;
		type(editor, "ok");
		expect(marked(editor.state)).toBe("ok|\n");
	});
});
