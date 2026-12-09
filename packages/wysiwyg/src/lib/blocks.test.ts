/**
 * Whole blocks as units: removing and moving a range of top-level blocks, the text
 * selection that spans them, and selected blocks following an edit.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import {
	blocksMarkdown,
	Editor,
	moveBlocks,
	removeBlocks,
	selectionOverBlocks,
	setBlockType,
} from "../index.js";
import { marked, stateOf } from "../test/helpers.js";

describe("removeBlocks", () => {
	test("removes the range and leaves the caret at what stands there now", () => {
		let state = removeBlocks(stateOf("|a\n\nb\n\nc\n\nd"), { from: 1, to: 2 });
		expect(marked(state)).toBe("a\n\n|d\n");
	});

	test("leaves an empty paragraph when every block goes", () => {
		let state = removeBlocks(stateOf("|a\n\n---"), { from: 0, to: 1 });
		expect(marked(state)).toBe("|\n");
	});
});

describe("moveBlocks", () => {
	test("moves a range down past the block after it", () => {
		let moved = moveBlocks(stateOf("|a\n\nb\n\nc"), { from: 0, to: 1 }, 3);
		expect(marked({ ...moved.state, selection: stateOf("|x").selection })).toBe("|c\n\na\n\nb\n");
		expect(moved.range).toEqual({ from: 1, to: 2 });
	});

	test("moves a block up", () => {
		let moved = moveBlocks(stateOf("|a\n\nb\n\nc"), { from: 2, to: 2 }, 0);
		expect(blocksMarkdown(moved.state, { from: 0, to: 2 })).toBe("c\n\na\n\nb\n");
	});

	test("leaves the document alone for a target inside the range", () => {
		let state = stateOf("|a\n\nb");
		expect(moveBlocks(state, { from: 0, to: 1 }, 1).state).toBe(state);
	});
});

describe("selectionOverBlocks", () => {
	test("spans from the start of the first block's text to the end of the last", () => {
		let state = stateOf("|one\n\n---\n\ntwo");
		let selection = selectionOverBlocks(state, { from: 0, to: 2 });
		expect(selection && marked({ ...state, selection })).toBe("«one\n\n---\n\ntwo»\n");
	});

	test("is undefined over a range with no text", () => {
		expect(selectionOverBlocks(stateOf("|one\n\n---\n\ntwo"), { from: 1, to: 1 })).toBeUndefined();
	});
});

describe("Editor block selection", () => {
	/** @returns An editor over `source` */
	function editorOf(source: string): Editor {
		return new Editor(stateOf(`|${source}`).document);
	}

	test("a command run with blocks selected applies to all of them", () => {
		let editor = editorOf("one\n\ntwo\n\nthree");
		editor.selectBlocks(0, 1);
		editor.run((state) => setBlockType(state, { type: "heading", level: 2 }));
		expect(blocksMarkdown(editor.state, { from: 0, to: 2 })).toBe("## one\n\n## two\n\nthree\n");
		expect(editor.selectedBlocks).toMatchObject({ from: 0, to: 1 });
	});

	test("the selected blocks follow a block added before them elsewhere", () => {
		let editor = editorOf("one\n\ntwo");
		editor.selectBlocks(1);
		editor.apply([{ op: "add", path: "/children/0", value: stateOf("|new").document.children[0] }]);
		expect(editor.selectedBlocks).toMatchObject({ from: 2, to: 2 });
	});

	test("moving keeps the moved blocks selected", () => {
		let editor = editorOf("one\n\ntwo\n\nthree");
		editor.selectBlocks(0);
		editor.moveBlocks(2);
		expect(blocksMarkdown(editor.state, { from: 0, to: 2 })).toBe("two\n\none\n\nthree\n");
		expect(editor.selectedBlocks).toMatchObject({ from: 1, to: 1 });
	});

	test("deselecting puts the caret at the end of the last block selected", () => {
		let editor = editorOf("one\n\ntwo");
		editor.selectBlocks(1, 0);
		editor.deselectBlocks();
		expect(editor.selectedBlocks).toBeUndefined();
		expect(marked(editor.state)).toBe("one|\n\ntwo\n");
	});
});
