/**
 * Pasted HTML and plain text as blocks, and inserting them at the caret. HTML is parsed
 * with `@sdxc/html`, which builds the same node shape a browser's `DOMParser` does.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { parseDocument } from "@sdxc/html/document";
import { Markdown } from "@sdxc/markdown";
import { describe, expect, test } from "vitest";

import type { PastedNode } from "../index.js";

import { fromHTML, fromText, insertBlocks } from "../index.js";
import { blocksOf, marked, stateOf } from "../test/helpers.js";

import { NO_POSITION } from "./tree.js";

/** @returns Pasted HTML written back as Markdown, which is what the editor would store */
function pasted(html: string): string {
	let parsed = parseDocument(html);
	if (parsed.status !== "success") throw parsed.error;
	let blocks = fromHTML(parsed.data.body as unknown as PastedNode);
	let written = Markdown.stringify({ type: "document", children: blocks, position: NO_POSITION });
	if (written.status !== "success") throw written.error;
	return written.data;
}

describe("fromHTML", () => {
	test("keeps headings, paragraphs, marks and links", () => {
		expect(
			pasted(
				'<h2>Title</h2><p>Some <b>bold</b>, <i>it</i>, <s>old</s> and <a href="/x">a link</a>.</p>',
			),
		).toBe("## Title\n\nSome **bold**, _it_, ~~old~~ and [a link](/x).\n");
	});

	test("reads lists, task boxes, quotes, code and rules", () => {
		expect(
			pasted(
				'<ul><li><input type="checkbox" checked> done</li><li><input type="checkbox"> todo</li></ul>' +
					'<blockquote><p>quoted</p></blockquote><pre><code class="language-ts">let a = 1;\n</code></pre><hr>',
			),
		).toBe("- [x] done\n- [ ] todo\n\n> quoted\n\n```ts\nlet a = 1;\n```\n\n---\n");
	});

	test("decides bold by inline style, as word processors write it", () => {
		expect(
			pasted(
				'<b style="font-weight:normal" id="docs-internal-guid"><p><span style="font-weight:700">Bold</span> and <span style="font-style:italic">it</span></p></b>',
			),
		).toBe("**Bold** and _it_\n");
	});

	test("drops scripts, styles and script links", () => {
		expect(
			pasted('<style>p{}</style><p><a href="javascript:alert(1)">x</a><script>bad()</script></p>'),
		).toBe("x\n");
	});

	test("drops script links whose scheme hides a tab, newline or control character", () => {
		expect(
			pasted(
				'<p><a href="java&#9;script:alert(1)">a</a> <a href="&#1;javascript:alert(1)">b</a> ' +
					'<a href="JaVa&#10;ScRiPt:alert(1)">c</a> <a href="mailto:me@site.com">d</a></p>',
			),
		).toBe("a b c [d](mailto:me@site.com)\n");
	});

	test("keeps web and inline image sources and drops script ones", () => {
		expect(
			pasted(
				'<p><img src="java&#9;script:alert(1)" alt="bad"><img src="https://site.com/a.png" alt="ok">' +
					'<img src="data:image/png;base64,AA==" alt="inline"></p>',
			),
		).toBe("![ok](https://site.com/a.png)![inline](data:image/png;base64,AA==)\n");
	});

	test("gathers loose inline content into paragraphs", () => {
		expect(pasted("one<br>two<div>three</div>")).toBe("one\\\ntwo\n\nthree\n");
	});
});

describe("fromText", () => {
	test("pastes each blank-line-separated chunk as a paragraph, Markdown kept as text", () => {
		let state = insertBlocks(stateOf("|"), fromText("# Hi\r\n\r\n**a**\nb"));
		expect(state.document.children.map((block) => block.type)).toEqual(["paragraph", "paragraph"]);
		expect(marked(state)).toBe("\\# Hi\n\n\\*\\*a\\*\\*\\\nb|\n");
	});
});

describe("insertBlocks", () => {
	test("pastes one paragraph inline without splitting the block", () => {
		expect(marked(insertBlocks(stateOf("a|b"), blocksOf("**x** y")))).toBe("a**x** y|b\n");
	});

	test("joins the first and last pasted paragraphs to the text around the caret", () => {
		expect(marked(insertBlocks(stateOf("a|b"), blocksOf("x\n\n## h\n\ny")))).toBe(
			"ax\n\n## h\n\ny|b\n",
		);
	});

	test("puts the caret before the rest of the block after a pasted list", () => {
		expect(marked(insertBlocks(stateOf("a|b"), blocksOf("- x\n- y")))).toBe(
			"a\n\n- x\n- y\n\n|b\n",
		);
	});

	test("writes blocks as their plain text into a code block", () => {
		expect(marked(insertBlocks(stateOf("```\n|\n```"), blocksOf("**x**\n\n- y")))).toBe(
			"```\nx\n\ny|\n```\n",
		);
	});
});
