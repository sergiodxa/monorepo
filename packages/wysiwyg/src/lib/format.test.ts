/**
 * Marks, links, block types, lists, quotes and task boxes, each stated as the Markdown
 * before and after, with the selection checked to stay on the same text.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import {
	hasMark,
	insertText,
	setBlockType,
	setLink,
	toggleBlockquote,
	toggleChecked,
	toggleList,
	toggleMark,
} from "../index.js";
import { markdownOf, marked, stateOf } from "../test/helpers.js";

describe("toggleMark", () => {
	test("bolds a selection and keeps it selected", () => {
		expect(marked(toggleMark(stateOf("a«bc»d"), "strong"))).toBe("a«**bc**»d\n");
	});

	test("unbolds a selection that is bold throughout", () => {
		expect(marked(toggleMark(stateOf("**a«bc»d**"), "strong"))).toBe("**a**«bc»**d**\n");
	});

	test("joins a new bold span to the one beside it", () => {
		expect(markdownOf(toggleMark(stateOf("**ab**«cd»"), "strong"))).toBe("**abcd**\n");
	});

	test("bolds across blocks, skipping code blocks", () => {
		let next = toggleMark(stateOf("a«b\n\n```\ncode\n```\n\nc»d"), "strong");
		expect(markdownOf(next)).toBe("a**b**\n\n```\ncode\n```\n\n**c**d\n");
	});

	test("keeps the whitespace at a span's edge outside its delimiters", () => {
		expect(markdownOf(toggleMark(stateOf("a« b »c"), "strong"))).toBe("a **b** c\n");
	});

	test("on a caret, sets the marks the next text takes and reports them", () => {
		let next = toggleMark(stateOf("a|b"), "emphasis");
		expect(next.marks).toEqual([{ type: "emphasis" }]);
		expect(hasMark(next, "emphasis")).toBe(true);
	});

	test("marks inline code without touching an image beside it", () => {
		expect(markdownOf(toggleMark(stateOf("«a![x](/i.png)»"), "code"))).toBe("`a`![x](/i.png)\n");
	});
});

describe("setLink", () => {
	test("links a selection", () => {
		expect(markdownOf(setLink(stateOf("see «docs» now"), "/docs"))).toBe("see [docs](/docs) now\n");
	});

	test("unlinks the whole link around a caret", () => {
		expect(markdownOf(setLink(stateOf("see [do|cs](/docs) now"), null))).toBe("see docs now\n");
	});

	test("inserts the address as linked text when the caret is outside a link", () => {
		expect(marked(setLink(stateOf("see | now"), "https://example.com"))).toBe(
			"see <https://example.com>| now\n",
		);
	});
});

describe("setBlockType", () => {
	test("turns paragraphs into a heading level", () => {
		expect(markdownOf(setBlockType(stateOf("«a\n\nb»"), { type: "heading", level: 2 }))).toBe(
			"## a\n\n## b\n",
		);
	});

	test("turns a paragraph into code, keeping its text", () => {
		expect(markdownOf(setBlockType(stateOf("**a**|"), { type: "code", language: "js" }))).toBe(
			"```js\na\n```\n",
		);
	});

	test("turns code into a paragraph with its lines as hard breaks", () => {
		expect(markdownOf(setBlockType(stateOf("```\na|\nb\n```"), { type: "paragraph" }))).toBe(
			"a\\\nb\n",
		);
	});
});

describe("toggleList", () => {
	test("wraps paragraphs into one list", () => {
		expect(markdownOf(toggleList(stateOf("«a\n\nb»"), "bullet"))).toBe("- a\n- b\n");
	});

	test("turns a bullet list into a task list in place", () => {
		expect(marked(toggleList(stateOf("- a|\n- b"), "task"))).toBe("- [ ] a|\n- [ ] b\n");
	});

	test("lifts items out when they already are that kind of list", () => {
		expect(markdownOf(toggleList(stateOf("1. «a\n2. b»"), "ordered"))).toBe("a\n\nb\n");
	});

	test("joins a new list to a list of the same kind above it", () => {
		expect(markdownOf(toggleList(stateOf("- a\n\n|b"), "bullet"))).toBe("- a\n- b\n");
	});
});

describe("toggleBlockquote", () => {
	test("wraps and unwraps the blocks the selection touches", () => {
		let quoted = toggleBlockquote(stateOf("«a\n\nb»"));
		expect(markdownOf(quoted)).toBe("> a\n>\n> b\n");
		expect(markdownOf(toggleBlockquote(quoted))).toBe("a\n\nb\n");
	});
});

describe("toggleChecked", () => {
	test("ticks a task box", () => {
		expect(markdownOf(toggleChecked(stateOf("- [ ] a|"), [0, 0]))).toBe("- [x] a\n");
	});

	test("leaves an item without a box as it is", () => {
		let state = stateOf("- a|");
		expect(toggleChecked(state, [0, 0])).toBe(state);
	});
});

describe("the documented example", () => {
	test("bolds the next typed text and keeps its trailing space outside the bold", () => {
		let state = toggleMark(stateOf("|Hello"), "strong");
		expect(markdownOf(insertText(state, "Hi "))).toBe("**Hi** Hello\n");
	});
});

test("a code block made at the end of the document gets a paragraph after it to leave it for", () => {
	let next = setBlockType(stateOf("one\n\ntwo|"), { type: "code" });
	expect(next.document.children.map((block) => block.type)).toEqual([
		"paragraph",
		"code",
		"paragraph",
	]);
	expect(markdownOf(next)).toBe("one\n\n```\ntwo\n```\n");
});

describe("nested marks", () => {
	test("bold inside a longer emphasis loads and writes as one emphasis", () => {
		expect(markdownOf(stateOf("(*the **one** word*)|"))).toBe("(_the **one** word_)\n");
	});

	test("bolding a word inside an emphasis keeps the emphasis whole", () => {
		expect(markdownOf(toggleMark(stateOf("_the «one» word_"), "strong"))).toBe(
			"_the **one** word_\n",
		);
	});
});
