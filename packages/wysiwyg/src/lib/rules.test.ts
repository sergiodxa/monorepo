/**
 * Markdown typed into the editor, each case the text before a keystroke, the character
 * typed, and the Markdown the rule leaves with the caret marked in it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import type { EditorState } from "../index.js";

import { applyInputRules, insertText, markdownRules } from "../index.js";
import { marked, stateOf } from "../test/helpers.js";

/** @returns The state after typing `keys` one at a time at the caret of `source`, rules running after each */
function typed(source: string, keys: string): EditorState {
	let state = stateOf(source);
	for (let key of keys) {
		state = insertText(state, key);
		state = applyInputRules(state, markdownRules()) ?? state;
	}
	return state;
}

/** @returns What typing `keys` at the caret of `source` leaves, with the caret marked */
function typing(source: string, keys: string): string {
	return marked(typed(source, keys));
}

describe("block shortcuts", () => {
	test.each([
		["# ", "# |\n"],
		["### ", "### |\n"],
		["- ", "- |\n"],
		["* ", "- |\n"],
		["1. ", "1. |\n"],
		["> ", "> |\n"],
		["[] ", "- [ ] |\n"],
		["[x] ", "- [x] |\n"],
		["```ts ", "```ts\n|\n```\n"],
	])("%j", (keys, expected) => {
		expect(typing("|", keys)).toBe(expected);
	});

	test("keeps the text after the caret in the new block", () => {
		expect(typing("|Title", "## ")).toBe("## |Title\n");
	});

	test("turns --- into a rule with a paragraph to keep typing in", () => {
		let next = typed("|", "---");
		expect(next.document.children.map((block) => block.type)).toEqual([
			"thematicBreak",
			"paragraph",
		]);
	});

	test("leaves a prefix typed mid-paragraph as text", () => {
		expect(typing("a|", " ## ")).toBe("a ## |\n");
	});

	test("leaves Markdown in a code block as text", () => {
		expect(typing("```\n|\n```", "# ")).toBe("```\n# |\n```\n");
	});
});

describe("mark shortcuts", () => {
	test.each([
		["**bold**", "a **bold**|\n"],
		["__bold__", "a **bold**|\n"],
		["*it*", "a _it_|\n"],
		["_it_", "a _it_|\n"],
		["~~gone~~", "a ~~gone~~|\n"],
		["`code`", "a `code`|\n"],
	])("%j", (keys, expected) => {
		expect(typing("a|", ` ${keys}`)).toBe(expected);
	});

	test("continues without the mark it just applied", () => {
		expect(typing("|", "**bold** x")).toBe("**bold** x|\n");
	});

	test("leaves a delimiter inside a word alone", () => {
		expect(typing("|", "snake_case_name")).toBe("snake\\_case\\_name|\n");
	});
});
