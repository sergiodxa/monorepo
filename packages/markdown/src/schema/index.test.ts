/**
 * Tests for the document schema: a parsed document posted as JSON without positions comes
 * back as a tree that stringifies to the same Markdown, and malformed trees are refused at
 * the path that broke.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import * as s from "@remix-run/data-schema";
import { unwrap } from "@sdxc/result";
import { describe, expect, test } from "vitest";

import { Markdown } from "../index.js";
import { github } from "../plugin/cross-references.js";

import { blockSchema, documentSchema, inlineSchema } from "./index.js";

/** Parse options that reach every node type the source below writes. */
const OPTIONS: Markdown.Options = {
	tags: { callout: {}, badge: { content: "inline" } },
	html: { details: [], summary: [], kbd: [] },
	crossReferences: [github({ repository: "acme/app" })],
};

/** A source with one of nearly every node type in it. */
const SOURCE = [
	"# Title {% #intro .lead %}",
	"",
	'Some *emphasis*, **strong**, ~~gone~~, `code`, [a link](https://a.com "T") and ![alt](/i.png).',
	"Line  ",
	"break, <kbd>K</kbd>, footnote[^1], and #12.",
	"",
	"```ts",
	"let x = 1;",
	"```",
	"",
	"- [x] done",
	"- open",
	"",
	"3. three",
	"",
	"> quote",
	"",
	"> [!TIP]",
	"> Tip.",
	"",
	"| a | b |",
	"| :- | -: |",
	"| 1 | 2 |",
	"",
	"---",
	"",
	'<callout kind="info" count={2} on={true}>',
	'Inside <badge label="x">new</badge> {/* aside */}',
	"</callout>",
	"",
	"<details>",
	"<summary>More</summary>",
	"",
	"Hidden.",
	"</details>",
	"",
	"[^1]: The note.",
	"",
].join("\n");

/** The tree as an editor posts it: JSON with every `position` dropped. */
function posted(document: Markdown.Document): unknown {
	return JSON.parse(
		JSON.stringify(document, (key, value) => (key === "position" ? undefined : value)),
	);
}

describe("documentSchema", () => {
	test("a posted document without positions stringifies to the same Markdown", () => {
		let parsed = unwrap(Markdown.parse(SOURCE, OPTIONS)).document;
		let expected = unwrap(Markdown.stringify(parsed, OPTIONS));
		let document = s.parse(documentSchema, posted(parsed));
		expect(unwrap(Markdown.stringify(document, OPTIONS))).toBe(expected);
	});

	test("covers every node type the source holds", () => {
		let parsed = unwrap(Markdown.parse(SOURCE, OPTIONS)).document;
		let types = new Set<string>();
		let visit = (node: Markdown.Node): void => {
			types.add(node.type);
			if ("children" in node) for (let child of node.children) visit(child);
		};
		visit(parsed);
		expect([...types]).toEqual(
			expect.arrayContaining([
				"alert",
				"blockquote",
				"code",
				"comment",
				"crossReference",
				"element",
				"emphasis",
				"footnoteDefinition",
				"footnoteReference",
				"hardBreak",
				"heading",
				"image",
				"inlineCode",
				"link",
				"list",
				"listItem",
				"paragraph",
				"strikethrough",
				"strong",
				"table",
				"tableCell",
				"tableRow",
				"tag",
				"text",
				"thematicBreak",
			]),
		);
	});

	test("fills in missing positions and attributes", () => {
		let document = s.parse(documentSchema, {
			type: "document",
			children: [{ type: "paragraph", children: [{ type: "text", value: "Hi" }] }],
		});
		expect(document.children[0]).toEqual({
			type: "paragraph",
			attributes: {},
			children: [{ type: "text", value: "Hi", position: expect.any(Object) }],
			position: {
				start: { line: 1, column: 1, offset: 0 },
				end: { line: 1, column: 1, offset: 0 },
			},
		});
	});

	test("keeps a cross-reference's fields and variables in attributes", () => {
		let node = s.parse(inlineSchema, {
			type: "crossReference",
			source: "github",
			kind: "issue",
			written: "#12",
			fields: { number: 12 },
			number: 12,
		});
		expect(node).toMatchObject({ kind: "issue", fields: { number: 12 }, number: 12 });
		let tag = s.parse(blockSchema, {
			type: "tag",
			name: "callout",
			attributes: { title: { type: "variable", name: "name" }, list: [1, "a", { b: null }] },
			children: [],
		});
		expect(tag).toMatchObject({
			attributes: { title: { type: "variable", name: "name" }, list: [1, "a", { b: null }] },
		});
	});

	test("drops keys no node type defines", () => {
		let document = s.parse(documentSchema, {
			type: "document",
			children: [{ type: "thematicBreak", id: "x", onclick: "y" }],
		});
		expect(Object.keys(document.children[0] ?? {}).sort()).toEqual([
			"attributes",
			"position",
			"type",
		]);
	});

	test.each([
		["a node type that does not exist", { type: "video", src: "/v.mp4" }],
		[
			"a block inside a paragraph",
			{ type: "paragraph", children: [{ type: "paragraph", children: [] }] },
		],
		["a heading level past six", { type: "heading", level: 7, children: [] }],
		["an element off the allowlist", { type: "element", name: "script", children: [] }],
		["a text node without a value", { type: "paragraph", children: [{ type: "text" }] }],
		["a function-like attribute value", { type: "thematicBreak", attributes: { a: undefined } }],
	])("refuses %s", (_, block) => {
		let result = s.parseSafe(documentSchema, { type: "document", children: [block] });
		expect(result.success).toBe(false);
	});

	test("keeps where a mixed tag was written", () => {
		let options = { tags: { spoiler: { content: "mixed" } } } satisfies Markdown.Options;
		let { document } = unwrap(Markdown.parse("A <spoiler>b</spoiler>", options));

		let read = s.parse(documentSchema, posted(document));

		expect(read.children[0]).toMatchObject({ children: [{}, { display: "inline" }] });
		expect(unwrap(Markdown.stringify(read))).toBe("A <spoiler>b</spoiler>\n");
	});

	test("refuses a value that is not a document", () => {
		expect(s.parseSafe(documentSchema, { type: "paragraph", children: [] }).success).toBe(false);
		expect(s.parseSafe(documentSchema, "# Title").success).toBe(false);
	});
});
