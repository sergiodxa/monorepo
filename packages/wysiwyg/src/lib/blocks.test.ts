/**
 * Whole blocks as units: removing and moving a range of top-level blocks, the text
 * selection that spans them, and selected blocks following an edit.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Markdown } from "@sdxc/markdown";
import { describe, expect, test } from "vitest";

import {
	BLOCKS_MIME_TYPE,
	blocksText,
	Editor,
	moveBlocks,
	removeBlocks,
	selectionOverBlocks,
	setBlockType,
} from "../index.js";
import { markdownClipboard } from "../markdown-clipboard.js";
import { blocksOf, markdownOf, marked, stateOf } from "../test/helpers.js";

import { blocksJSON, readBlocksJSON, selectedContent } from "./blocks.js";
import { insertBlocks } from "./paste.js";
import { NO_POSITION } from "./tree.js";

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
		expect(markdownOf(moved.state)).toBe("c\n\na\n\nb\n");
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
		expect(markdownOf(editor.state)).toBe("## one\n\n## two\n\nthree\n");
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
		expect(markdownOf(editor.state)).toBe("two\n\none\n\nthree\n");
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

describe("blocksText", () => {
	test("writes what a reader sees, formatting dropped", () => {
		let blocks = blocksOf(
			"# **Title**\n\nA [link](/a) and `code`  \nnext\n\n- one\n- two\n\n> quote\n\n---\n\n```\nlet x;\n```",
		);
		expect(blocksText(blocks)).toBe(
			"Title\n\nA link and code\nnext\n\none\ntwo\n\nquote\n\nlet x;",
		);
	});
});

describe("blocksJSON", () => {
	test("round-trips blocks through readBlocksJSON without positions", () => {
		let state = stateOf("|# one\n\n- [x] two\n\nthree");
		let json = blocksJSON(state, { from: 0, to: 1 });
		expect(json).not.toContain("position");
		expect(readBlocksJSON(json)).toEqual(state.document.children.slice(0, 2));
	});

	test.each(["not json", "{}", "[1]", '[{"kind":"x"}]'])("reads %s as no blocks", (json) => {
		expect(readBlocksJSON(json)).toEqual([]);
	});
});

describe("Editor.serialize", () => {
	test("writes the tree as JSON without positions", () => {
		let editor = new Editor(stateOf("|**one**").document);
		let json = editor.serialize();
		expect(json).not.toContain("position");
		expect(JSON.parse(json)).toMatchObject({
			type: "document",
			children: [{ type: "paragraph", children: [{ type: "strong" }] }],
		});
	});

	test("writes the tree as JSON with markdownClipboard() too", () => {
		let editor = new Editor(stateOf("|**one**").document, { extensions: [markdownClipboard()] });
		expect(JSON.parse(editor.serialize())).toMatchObject({ type: "document" });
	});
});

describe("Editor.writeClipboard", () => {
	test("writes the blocks as JSON and as plain text", () => {
		let data = new Map<string, string>();
		let transfer = { setData: (type: string, value: string) => data.set(type, value) };
		let editor = new Editor(stateOf("|# one\n\n**two**").document);
		editor.writeClipboard(transfer as unknown as DataTransfer, { from: 0, to: 1 });
		expect(data.get("text/plain")).toBe("one\n\ntwo");
		expect(readBlocksJSON(data.get(BLOCKS_MIME_TYPE) ?? "")).toHaveLength(2);
	});

	test("writes Markdown as the plain text with markdownClipboard()", () => {
		let data = new Map<string, string>();
		let transfer = { setData: (type: string, value: string) => data.set(type, value) };
		let editor = new Editor(stateOf("|# one\n\n**two**").document, {
			extensions: [markdownClipboard()],
		});
		editor.writeClipboard(transfer as unknown as DataTransfer, { from: 0, to: 1 });
		expect(data.get("text/plain")).toBe("# one\n\n**two**\n");
	});
});

describe("selectedContent", () => {
	/** @returns The blocks the selection in `source` covers, written as Markdown */
	function copied(source: string, options: Markdown.Options = {}): string {
		let children = selectedContent(stateOf(source, options));
		let written = Markdown.stringify({ type: "document", children, position: NO_POSITION });
		if (written.status !== "success") throw written.error;
		return written.data;
	}

	test("cuts the first and last paragraphs at the selection's ends", () => {
		expect(copied("one **t«wo**\n\nthree\n\nfo»ur")).toBe("**wo**\n\nthree\n\nfo\n");
	});

	test("keeps the list and item around a selection that starts inside one", () => {
		expect(copied("- a«lpha\n- beta\n\nga»mma")).toBe("- lpha\n- beta\n\nga\n");
	});

	test("keeps a quote and drops the blocks outside the selection", () => {
		expect(copied("before\n\n> q«uote\n\naft»er\n\nlast")).toBe("> uote\n\naft\n");
	});

	test("keeps an inline tag in a paragraph the selection crosses", () => {
		let options: Markdown.Options = { tags: { mention: { content: "none" } } };
		expect(copied('h«i <mention handle="ada" />\n\nby»e', options)).toBe(
			'i <mention handle="ada" />\n\nby\n',
		);
	});

	test("pastes back as the same structure, joining the text around the caret", () => {
		let blocks = selectedContent(stateOf("one **t«wo**\n\nfo»ur"));
		expect(markdownOf(insertBlocks(stateOf("A|B"), blocks))).toBe("A**wo**\n\nfoB\n");
	});
});
