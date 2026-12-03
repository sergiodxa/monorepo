/**
 * Checks the visitor that turns soft line breaks into hard ones: every newline inside
 * a paragraph becomes a hard break wherever it stands, code keeps its newlines, and a
 * stringified walk parses back to the same breaks.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import { unwrap } from "@sdxc/result";
import { describe, expect, test } from "vitest";

import type { Markdown as MarkdownTypes } from "../index.js";

import { toHTML } from "../html/index.js";
import { Markdown } from "../index.js";

import { breaks } from "./breaks.js";

/**
 * @param source - The markdown to read and walk
 * @returns The walked document
 */
function walk(source: string): MarkdownTypes.Document {
	return unwrap(Markdown.walk(unwrap(Markdown.parse(source)).document, breaks()));
}

/**
 * @param node - The node to read
 * @returns The type of every inline node under it, in document order
 */
function inlineTypes(node: MarkdownTypes.Node): string[] {
	if (!("children" in node)) return [node.type];
	return node.children.flatMap((child) => inlineTypes(child));
}

describe("breaks", () => {
	test("turns a soft break into a hard break at the same position", () => {
		let document = unwrap(Markdown.parse("line one\nline two")).document;
		let paragraph = document.children[0] as MarkdownTypes.Paragraph;
		let soft = paragraph.children[1] as MarkdownTypes.SoftBreak;

		let walked = unwrap(Markdown.walk(document, breaks()));
		let hard = (walked.children[0] as MarkdownTypes.Paragraph).children[1];

		expect(hard).toEqual({ type: "hardBreak", position: soft.position });
	});

	test("renders every newline of a paragraph as a line break", () => {
		expect(toHTML(walk("one\ntwo\nthree"))).toBe("<p>one<br />two<br />three</p>");
	});

	test("reaches breaks inside emphasis, blockquotes and list items", () => {
		let walked = walk("> *a\nb*\n\n- c\n  d");
		expect(inlineTypes(walked)).not.toContain("softBreak");
		expect(inlineTypes(walked).filter((type) => type === "hardBreak")).toHaveLength(2);
	});

	test("keeps hard breaks the author already wrote", () => {
		expect(inlineTypes(walk("one  \ntwo\\\nthree"))).toEqual([
			"text",
			"hardBreak",
			"text",
			"hardBreak",
			"text",
		]);
	});

	test("leaves code blocks as written", () => {
		let walked = walk("```\na\nb\n```");
		expect((walked.children[0] as MarkdownTypes.Code).content).toBe("a\nb\n");
	});

	test("shares a document with no soft break", () => {
		let document = unwrap(Markdown.parse("# Title\n\nOne line.")).document;
		expect(unwrap(Markdown.walk(document, breaks()))).toBe(document);
	});

	test("stringifies to source that parses back to the same hard breaks", () => {
		let walked = walk("one\ntwo");
		let source = unwrap(Markdown.stringify(walked));
		expect(source).toBe("one\\\ntwo\n");
		expect(inlineTypes(walk(source))).toEqual(inlineTypes(walked));
		expect(unwrap(Markdown.stringify(walk(source)))).toBe(source);
	});
});
