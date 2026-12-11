/**
 * Block ids given on first reference: they save as annotations, follow their block through
 * edits, stay on the first half of a split, and reach other copies of the document.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Markdown } from "@sdxc/markdown";
import { describe, expect, test, vi } from "vitest";

import { Editor, insertParagraph, setBlockType, toggleList } from "../index.js";
import { stateOf } from "../test/helpers.js";

/** @returns An editor over `source`, its selection where the source marks it */
function editorOf(source: string): Editor {
	let editor = new Editor(stateOf(source).document);
	editor.run((state) => ({ ...state, selection: stateOf(source).selection }));
	return editor;
}

/** @returns The editor's document as Markdown */
function markdownOf(editor: Editor): string {
	let written = Markdown.stringify(editor.state.document);
	if (written.status !== "success") throw written.error;
	return written.data;
}

describe("block ids", () => {
	test("a document nothing refers to saves without ids", () => {
		let editor = editorOf("one\n\ntw|o");
		editor.run(insertParagraph);
		expect(markdownOf(editor)).not.toContain("{%");
	});

	test("a block gets an id when asked, which saves with it and is the same the next time", () => {
		let editor = editorOf("one\n\ntw|o");
		let id = editor.blockId([1]);
		expect(id).toMatch(/^[a-z][a-z2-9]{5}$/);
		expect(editor.blockId([1])).toBe(id);
		expect(markdownOf(editor)).toContain(`{% #${id} %}`);
	});

	test("generates ids an annotation can hold, every time", () => {
		for (let index = 0; index < 200; index++) {
			let editor = editorOf("|one");
			let id = editor.blockId([0]);
			expect(markdownOf(editor)).toBe(`{% #${id} %}\none\n`);
		}
	});

	test("keeps an id the author wrote", () => {
		let editor = editorOf("# Install {% #install %}\n\n|text");
		expect(editor.blockId([0])).toBe("install");
	});

	test("follows its block when blocks are added before it or it changes type", () => {
		let editor = editorOf("on|e\n\ntwo");
		let id = editor.blockId([1]);
		editor.run(insertParagraph);
		expect(editor.findBlock(id)).toEqual([2]);
		editor.run((state) => ({ ...state, selection: stateOf("one\n\n|\n\ntwo").selection }));
		editor.run((state) => toggleList(state, "bullet"));
		expect(editor.findBlock(id)).toEqual([2]);
	});

	test("stays on the first half of a split block", () => {
		let editor = editorOf("ab|cd");
		let id = editor.blockId([0]);
		editor.run(insertParagraph);
		expect(editor.findBlock(id)).toEqual([0]);
		expect(markdownOf(editor).match(/{% #/g)).toHaveLength(1);
	});

	test("is not taken back by undo", () => {
		let editor = editorOf("a|");
		editor.run((state) => setBlockType(state, { type: "heading", level: 1 }));
		let id = editor.blockId([0]);
		editor.undo();
		expect(editor.findBlock(id)).toEqual([0]);
		expect(editor.state.document.children[0]?.type).toBe("paragraph");
	});

	test("reaches another copy of the document as a patch", () => {
		let a = editorOf("|one");
		let b = editorOf("|one");
		a.addEventListener("change", (event) => {
			if (event.origin === undefined) b.apply(event.patch);
		});
		let id = a.blockId([0]);
		expect(b.findBlock(id)).toEqual([0]);
	});
});

describe("id randomness", () => {
	test("a byte past the last whole multiple of the alphabet is drawn again", () => {
		let draws = [255, 0, 1, 2, 3, 4, 5];
		let spy = vi.spyOn(crypto, "getRandomValues").mockImplementation((array) => {
			if (array instanceof Uint8Array) array.fill(draws.shift() ?? 0);
			return array;
		});
		let editor = editorOf("one\n\ntw|o");
		expect(editor.blockId([1])).toBe("abcdef");
		spy.mockRestore();
	});
});
