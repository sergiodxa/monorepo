/**
 * Checks the editor's text arithmetic on its edge cases: a selection ending at a line start,
 * outdenting spaces and lines with no indentation, and positions past the end of the text.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import {
	countLines,
	indentLines,
	lineColumnOffset,
	outdentLines,
	parseLinePosition,
	selectedLines,
} from "./code-editor-text.js";

describe("code editor text", () => {
	test("a selection ending at a line start leaves that line out", () => {
		expect(selectedLines("a\nb\nc", 0, 4)).toEqual({ from: 0, to: 3 });
		expect(indentLines("a\nb\nc", 0, 4)).toEqual({
			from: 0,
			to: 3,
			text: "\ta\n\tb",
			selectionStart: 0,
			selectionEnd: 6,
		});
	});

	test("outdent takes a tab or up to four spaces and keeps unindented lines", () => {
		let edit = outdentLines("\ta\n      b\nc", 0, 12);
		expect(edit.text).toBe("a\n  b\nc");
		expect(edit.selectionStart).toBe(0);
		expect(edit.selectionEnd).toBe(7);
	});

	test("indents by the unit given and outdents by its width", () => {
		expect(indentLines("a\nb", 0, 3, "  ").text).toBe("  a\n  b");
		expect(outdentLines("    a\n b", 0, 8, 2).text).toBe("  a\nb");
	});

	test("offsets clamp past the last line and past a line's end", () => {
		expect(lineColumnOffset("ab\ncd", 2, 2)).toBe(4);
		expect(lineColumnOffset("ab\ncd", 9, 1)).toBe(3);
		expect(lineColumnOffset("ab\ncd", 1, 9)).toBe(2);
	});

	test("positions read as line or line:column", () => {
		expect(parseLinePosition("12:4")).toEqual({ line: 12, column: 4 });
		expect(parseLinePosition("3")).toEqual({ line: 3, column: 1 });
		expect(parseLinePosition("0")).toBeNull();
		expect(parseLinePosition("x")).toBeNull();
	});

	test("an empty text still counts one line", () => {
		expect(countLines("")).toBe(1);
		expect(countLines("a\n")).toBe(2);
	});
});
