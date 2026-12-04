/**
 * Tests the annotation tags learning notes parse with: each tag reads as a tag node with its
 * attributes, an unknown color refuses the parse so the caller falls back to plain Markdown,
 * and content without tags parses the same with or without them.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Markdown } from "@sdxc/markdown";
import { isFailure, unwrap } from "@sdxc/result";
import { describe, expect, test } from "vitest";

import { ANNOTATION_TAGS } from "~/app/services/annotations";

/** The names of every tag node in a parsed document, in document order. */
function tagNames(source: string): Array<string> {
	let { document } = unwrap(Markdown.parse(source, { tags: ANNOTATION_TAGS }));
	let names: Array<string> = [];
	let visit = (node: unknown) => {
		if (typeof node !== "object" || node === null) return;
		if ("type" in node && node.type === "tag" && "name" in node && typeof node.name === "string")
			names.push(node.name);
		if ("children" in node && Array.isArray(node.children)) node.children.forEach(visit);
	};
	visit(document);
	return names;
}

describe("annotation tags", () => {
	test("parses every annotation as a tag", () => {
		let source = [
			'A <mark color="green">highlight</mark>, a <circle>word</circle>, a <underline>line</underline>,',
			'a <correction was="teh">the</correction> and a <margin>note</margin>.',
			"",
			'<sticky color="pink">',
			"Remember this.",
			"</sticky>",
			"",
			'<flashcard front="What is 猫?">',
			"A cat.",
			"</flashcard>",
		].join("\n");
		expect(tagNames(source)).toEqual([
			"mark",
			"circle",
			"underline",
			"correction",
			"margin",
			"sticky",
			"flashcard",
		]);
	});

	test("refuses a color it does not know, so the body falls back to plain Markdown", () => {
		expect(
			isFailure(Markdown.parse('<mark color="purple">x</mark>', { tags: ANNOTATION_TAGS })),
		).toBe(true);
	});

	test("leaves content without annotations as it was", () => {
		let source = "# Title\n\nSome **bold** text and `<mark>` in code.";
		let plain = unwrap(Markdown.parse(source)).document;
		let annotated = unwrap(Markdown.parse(source, { tags: ANNOTATION_TAGS })).document;
		expect(annotated).toEqual(plain);
	});
});
