/**
 * Line marks on code blocks: which lines a selection covers, setting and clearing a mark
 * there, and marks following their lines as lines are typed above or deleted.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Markdown } from "@sdxc/markdown";

import { describe, expect, test } from "vitest";

import { markdownOf, stateOf } from "../test/helpers.js";

import {
	followLineMarks,
	followLines,
	lineMarkAt,
	markedLines,
	selectedCodeLines,
	setLineMark,
} from "./code.js";

/** The marks a post's fences use, in the order a line draws them. */
const MARKS = ["highlight", "add", "remove"];

/** @returns A code block holding `content`, with `attributes` */
function code(content: string, attributes: Markdown.Attributes = {}): Markdown.Code {
	return {
		type: "code",
		language: "ts",
		content,
		attributes,
		position: {
			start: { line: 1, column: 1, offset: 0 },
			end: { line: 1, column: 1, offset: 0 },
		},
	};
}

describe("selectedCodeLines", () => {
	test("reads the lines a selection covers inside one code block", () => {
		let state = stateOf("```ts\none\nt«wo\nthr»ee\nfour\n```\n");
		expect(selectedCodeLines(state)).toMatchObject({ path: [0], from: 2, to: 3 });
	});

	test("reads nothing for a selection outside code", () => {
		expect(selectedCodeLines(stateOf("Some |text.\n"))).toBeUndefined();
	});
});

describe("setLineMark", () => {
	test("marks the selected lines and writes them as the fence's annotation", () => {
		let state = setLineMark(stateOf("```ts\none\nt«wo\nthr»ee\n```\n"), "highlight", MARKS);
		expect(markdownOf(state)).toBe("```ts {% highlight={[2, 3]} %}\none\ntwo\nthree\n```\n");
	});

	test("moves a line from one mark to another", () => {
		let state = stateOf("```ts {% add={[1, 2]} %}\none\nt|wo\n```\n");
		let next = setLineMark(state, "remove", MARKS);
		expect(markdownOf(next)).toBe("```ts {% add={[1]} remove={[2]} %}\none\ntwo\n```\n");
	});

	test("clears a mark and drops an attribute left listing no line", () => {
		let state = stateOf('```ts {% path="a.ts" highlight={[2]} %}\none\nt|wo\n```\n');
		expect(markdownOf(setLineMark(state, null, MARKS))).toBe(
			'```ts {% path="a.ts" %}\none\ntwo\n```\n',
		);
	});

	test("reports the mark every selected line shares", () => {
		let state = stateOf("```ts {% add={[1, 2]} %}\no«ne\nt»wo\nthree\n```\n");
		expect(lineMarkAt(state, MARKS)).toBe("add");
		expect(lineMarkAt(stateOf("```ts {% add={[1]} %}\no«ne\nt»wo\n```\n"), MARKS)).toBe(undefined);
	});
});

describe("followLines", () => {
	test("shifts marks after a line typed above them", () => {
		let before = code("one\ntwo\nthree\n", { highlight: [2], remove: [3] });
		let after = followLines(before, code("zero\none\ntwo\nthree\n"), MARKS);
		expect(after.attributes).toEqual({ highlight: [3], remove: [4] });
	});

	test("keeps a mark on a line edited in place", () => {
		let before = code("one\ntwo\n", { add: [2] });
		expect(followLines(before, code("one\ntwo!\n"), MARKS).attributes).toEqual({ add: [2] });
	});

	test("drops the mark of a deleted line", () => {
		let before = code("one\ntwo\nthree\n", { add: [2, 3] });
		expect(followLines(before, code("one\nthree\n"), MARKS).attributes).toEqual({ add: [2] });
	});

	test("follows the block at the caret through an edit", () => {
		let previous = stateOf("```ts {% highlight={[2]} %}\n|one\ntwo\n```\n");
		let typed = stateOf("```ts {% highlight={[2]} %}\nzero\n|one\ntwo\n```\n");
		let block = followLineMarks(typed, previous, MARKS).document.children[0] as Markdown.Code;
		expect(markedLines(block, "highlight")).toEqual([3]);
	});
});
