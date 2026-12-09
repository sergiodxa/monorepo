/**
 * The CMS editor's load and save round trip: a body opened as the editor's document and
 * written back as Markdown, untouched, must render the same page the stored body did, for
 * the seeded posts and for every construct the published posts use.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Markdown } from "@sdxc/markdown";
import { toHTML } from "@sdxc/markdown/html";
import { markLines } from "@sdxc/wysiwyg";
import { parse } from "remix/data-schema";
import { describe, expect, test } from "vitest";

import { DOCUMENT_BODY } from "~/app/http/validators/cms/body";
import { editorDocument } from "~/app/services/editor-document";
import { seedBody } from "~/database/seed";

/** One body per construct the published posts use, each a source the editor must keep. */
const CONSTRUCTS: Record<string, string> = {
	headings: "# Title\n\n## Section\n\n### Subsection\n\n#### Deeper\n\nText.\n",
	setextHeadings: "Title\n=====\n\nSection\n-------\n",
	emphasis: "Some **bold**, _italic_, ~~struck~~ and `code` text.\n",
	nestedEmphasis: "(*el cual **debe** ser puro*) and **bold _with italic_ inside**.\n",
	links: 'A [link](https://sergiodxa.com "With a title") and <https://remix.run>.\n',
	referenceLinks: "Read [the docs][docs] first.\n\n[docs]: https://remix.run/docs\n",
	images: '![A diagram](https://sergiodxa.com/diagram.png "Caption")\n\nText after.\n',
	imageInLink: "[![Badge](https://img.shields.io/badge.svg)](https://github.com)\n",
	hardWrappedLines: "A paragraph written\nacross several lines\nof the source.\n",
	hardBreaks: "First line  \nsecond line\\\nthird line\n",
	bulletList: "- One\n- Two\n  - Nested\n  - Nested again\n- Three\n",
	orderedList: "3. Three\n4. Four\n5. Five\n",
	looseList: "- First paragraph\n\n  Second paragraph\n\n- Next item\n",
	taskList: "- [x] Done\n- [ ] Not yet\n",
	blockquote: "> A quote\n> across lines\n>\n> - with a list\n",
	alert: "> [!TIP]\n> Use the platform.\n",
	codeFence:
		'```tsx title="app/routes/home.tsx"\nexport default function Home() {\n\treturn <h1>Hi</h1>;\n}\n```\n',
	mermaid: "```mermaid\ngraph TD\n  A --> B\n```\n",
	annotatedFence:
		'```tsx {% path="app/components/fence.tsx" add={[2, 3]} remove={[1]} %}\nexport function Fence() {\nexport function Fence({ path }) {\n  return path;\n}\n```\n',
	highlightedFence: '```ts {% title="Config" highlight={[2]} %}\nlet a = 1;\nlet b = 2;\n```\n',
	escapedAnnotation:
		'````md\n```ts {\\% path="write the path here" %}\n// example code\n```\n````\n',
	crlfFence: '```ts {% path="app/fence.tsx" add={[1]} %}\r\nlet a = 1;\r\n```\r\n',
	tildeFence: "~~~sh\nbun install\n~~~\n",
	indentedCode: "Text.\n\n    let indented = true;\n",
	youtube: "Watch this:\n\nhttps://www.youtube.com/watch?v=dQw4w9WgXcQ\n\nThen read on.\n",
	table: "| Name | Value |\n| :--- | ----: |\n| a | 1 |\n| b | 2 |\n",
	htmlBlock: "<details>\n<summary>More</summary>\n\nHidden text.\n\n</details>\n",
	inlineHTML: "Press <kbd>Cmd</kbd>+<kbd>K</kbd> to search.\n",
	thematicBreak: "Before.\n\n---\n\nAfter.\n",
	escapes: "Literal \\*stars\\* and \\_underscores\\_ and a \\# hash.\n",
	emoji: "Shipped it :tada: today 🚀\n",
	footnoteLike: "A claim[^1].\n\n[^1]: The source.\n",
};

/** The page a document renders, with whitespace runs and empty paragraphs set aside. */
function rendered(document: Markdown.Document): string {
	return toHTML(document)
		.replace(/\s+/g, " ")
		.replace(/<p> ?<\/p>/g, "")
		.trim();
}

/** @returns `markdown` opened in the editor and saved back without an edit, as the form posts it */
function roundTrip(markdown: string): string {
	let json = editorDocument(markdown);
	if (json === null) throw new Error("The body did not open in the editor");
	return parse(DOCUMENT_BODY, json);
}

/** @returns The page `markdown` renders */
function page(markdown: string): string {
	let parsed = Markdown.parse(markdown);
	if (parsed.status !== "success") throw parsed.error;
	return rendered(parsed.data.document);
}

describe("editorDocument", () => {
	test.each(Object.entries(CONSTRUCTS))("keeps %s rendering the same after a save", (_, source) => {
		expect(page(roundTrip(source))).toBe(page(source));
	});

	test.each(Object.entries(CONSTRUCTS))(
		"writes %s the same way on every later save",
		(_, source) => {
			let once = roundTrip(source);
			expect(roundTrip(once)).toBe(once);
		},
	);

	test("keeps the seeded posts rendering the same after a save", () => {
		let source = seedBody("Ideas on Caching at the Edge");
		expect(page(roundTrip(source))).toBe(page(source));
		expect(roundTrip(source)).toBe(source);
	});

	test.each([
		'```tsx {% path="app/components/fence.tsx" add={[2, 3]} remove={[1]} %}\na\nb\nc\n```\n',
		'```ts {% title="Config" highlight={[2]} %}\na\nb\n```\n',
		'```sh {% path="Terminal" %}\nbun install\n```\n',
	])("writes a fence's annotation back as it was: %s", (source) => {
		expect(roundTrip(source)).toBe(source);
	});

	test("writes the language, file name and line marks set in the editor", () => {
		let json = editorDocument("```ts\nlet a = 1;\nlet b = 2;\n```\n");
		if (json === null) throw new Error("The body did not open in the editor");
		let document = JSON.parse(json) as Markdown.Document;
		let block = document.children[0] as Markdown.Code;
		let edited = markLines(
			{ ...block, language: "tsx", attributes: { path: "app/a.tsx" } },
			2,
			2,
			"add",
			["highlight", "add", "remove"],
		);
		let saved = parse(DOCUMENT_BODY, JSON.stringify({ ...document, children: [edited] }));
		expect(saved).toBe('```tsx {% path="app/a.tsx" add={[2]} %}\nlet a = 1;\nlet b = 2;\n```\n');
	});

	test("keeps an emphasis whole around a bold word", () => {
		expect(roundTrip("(*el cual **debe** ser puro*)\n")).toBe("(_el cual **debe** ser puro_)\n");
	});

	test("sends the editor a tree without source positions", () => {
		expect(editorDocument("A **bold** word.\n")).not.toContain('"position"');
	});

	test("opens an empty body as an empty document", () => {
		expect(roundTrip("")).toBe("");
	});
});
