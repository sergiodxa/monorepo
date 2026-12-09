/**
 * Typing, deleting and splitting, each stated as the Markdown before the edit and the
 * Markdown and caret after it, so a test reads as what a writer sees happen.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import {
	deleteBackward,
	deleteForward,
	insertLineBreak,
	insertParagraph,
	insertText,
	toggleMark,
} from "../index.js";
import { marked, stateOf } from "../test/helpers.js";

describe("insertText", () => {
	test("types at the caret and moves past what it typed", () => {
		expect(marked(insertText(stateOf("ab|c"), "XY"))).toBe("abXY|c\n");
	});

	test("takes the marks of the text before the caret", () => {
		expect(marked(insertText(stateOf("**ab|** c"), "X"))).toBe("**abX**| c\n");
	});

	test("leaves a link when typing at its end", () => {
		expect(marked(insertText(stateOf("[ab|](/x) c"), "X"))).toBe("[ab](/x)X| c\n");
	});

	test("replaces a selection across blocks, joining what is left", () => {
		expect(marked(insertText(stateOf("a«b\n\n- c\n- d»e"), "X"))).toBe("aX|e\n");
	});

	test("uses the marks a format command set on the caret", () => {
		let bold = toggleMark(stateOf("a|b"), "strong");
		expect(marked(insertText(bold, "X"))).toBe("a**X**|b\n");
	});

	test("writes plain text into a code block, newlines included", () => {
		expect(marked(insertText(stateOf("```js\nlet a|\n```"), " = 1;\n"))).toBe(
			"```js\nlet a = 1;\n|\n```\n",
		);
	});
});

describe("deleteBackward", () => {
	test("removes a whole grapheme, not half a surrogate pair", () => {
		expect(marked(deleteBackward(stateOf("a👍🏽|b")))).toBe("a|b\n");
	});

	test("joins a paragraph onto the one before it", () => {
		expect(marked(deleteBackward(stateOf("**a**\n\n|b")))).toBe("**a**|b\n");
	});

	test("turns a heading into a paragraph at its start", () => {
		expect(marked(deleteBackward(stateOf("## |Title")))).toBe("|Title\n");
	});

	test("lifts a list item out of its list, splitting the list", () => {
		expect(marked(deleteBackward(stateOf("1. a\n2. |b\n3. c")))).toBe("1. a\n\n|b\n\n3. c\n");
	});

	test("lifts a quoted paragraph out of the quote", () => {
		expect(marked(deleteBackward(stateOf("> |a\n>\n> b")))).toBe("|a\n\n> b\n");
	});

	test("removes an island before the caret", () => {
		expect(marked(deleteBackward(stateOf("a\n\n---\n\n|b")))).toBe("a\n\n|b\n");
	});

	test("does nothing at the start of the document", () => {
		let state = stateOf("|a");
		expect(deleteBackward(state)).toBe(state);
	});
});

describe("deleteForward", () => {
	test("removes the character after the caret", () => {
		expect(marked(deleteForward(stateOf("a|bc")))).toBe("a|c\n");
	});

	test("joins the next paragraph on at the end of a block", () => {
		expect(marked(deleteForward(stateOf("a|\n\n*b*")))).toBe("a|_b_\n");
	});
});

describe("insertParagraph", () => {
	test("splits a paragraph, keeping marks on both halves", () => {
		expect(marked(insertParagraph(stateOf("**ab|cd**")))).toBe("**ab**\n\n|**cd**\n");
	});

	test("starts a paragraph after a heading's end", () => {
		let next = insertParagraph(stateOf("# Title|"));
		expect(marked(next)).toBe("# Title\n\n|\n");
		expect(next.document.children[1]?.type).toBe("paragraph");
	});

	test("starts the next list item, unchecked in a task list", () => {
		expect(marked(insertParagraph(stateOf("- [x] ab|cd")))).toBe("- [x] ab\n- [ ] |cd\n");
	});

	test("leaves the list from an empty last item", () => {
		let next = insertParagraph(insertParagraph(stateOf("- a|")));
		expect(next.document.children.map((block) => block.type)).toEqual(["list", "paragraph"]);
		expect(next.selection.focus.path).toEqual([1]);
	});

	test("inserts a newline in a code block", () => {
		expect(marked(insertParagraph(stateOf("```\na|b\n```")))).toBe("```\na\n|b\n```\n");
	});
});

describe("insertLineBreak", () => {
	test("inserts a hard break in prose", () => {
		expect(marked(insertLineBreak(stateOf("a|b")))).toBe("a\\\n|b\n");
	});
});
