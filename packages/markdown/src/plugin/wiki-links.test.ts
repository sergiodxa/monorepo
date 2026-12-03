/**
 * Checks the visitor that turns `[[Target]]` and `[[Target|label]]` into links: the
 * caller resolves each target, an unresolved one keeps its brackets, links, code and
 * alt text are left alone, and every new node points back at its source.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import { unwrap } from "@sdxc/result";
import { describe, expect, test } from "vitest";

import type { Markdown as MarkdownTypes } from "../index.js";

import { toHTML } from "../html/index.js";
import { Markdown } from "../index.js";

import { headings } from "./headings.js";
import { wikiLinks } from "./wiki-links.js";

/** Allows the elements the element tests write. */
const OPTIONS = {
	html: { a: ["href"], kbd: [], span: [] },
} satisfies MarkdownTypes.Options;

/** The pages the resolver knows; any other target stays as written. */
const PAGES = new Set(["Home", "Getting Started", "API"]);

/**
 * @param target - The target as written between the brackets, trimmed
 * @returns The page's path, or `undefined` for a page the wiki lacks
 */
function resolve(target: string): string | undefined {
	if (!PAGES.has(target)) return undefined;
	return `/wiki/${target.toLowerCase().replaceAll(" ", "-")}`;
}

/**
 * @param source - The markdown to read
 * @returns The parsed document, failing the test when the parser rejected it
 */
function parse(source: string): MarkdownTypes.Document {
	return unwrap(Markdown.parse(source, OPTIONS)).document;
}

/**
 * @param source - The markdown to walk
 * @returns The walked document rendered as HTML
 */
function render(source: string): string {
	return toHTML(unwrap(Markdown.walk(parse(source), wikiLinks({ resolve }))));
}

describe("wikiLinks", () => {
	test("turns a target into a link showing the target", () => {
		expect(render("See [[Home]].")).toBe('<p>See <a href="/wiki/home">Home</a>.</p>');
	});

	test("shows the label after a pipe", () => {
		expect(render("Read [[Getting Started|the guide]] first.")).toBe(
			'<p>Read <a href="/wiki/getting-started">the guide</a> first.</p>',
		);
	});

	test("trims whitespace around the target and the label", () => {
		let seen: string[] = [];
		let document = parse("[[ API | reference ]]");
		let walked = unwrap(
			Markdown.walk(
				document,
				wikiLinks({
					resolve(target) {
						seen.push(target);
						return resolve(target);
					},
				}),
			),
		);
		expect(seen).toEqual(["API"]);
		expect(toHTML(walked)).toBe('<p><a href="/wiki/api">reference</a></p>');
	});

	test("links several targets in one text node and keeps the text between them", () => {
		expect(render("[[Home]], [[API]] and [[Home|back]]")).toBe(
			'<p><a href="/wiki/home">Home</a>, <a href="/wiki/api">API</a> and <a href="/wiki/home">back</a></p>',
		);
	});

	test("keeps the brackets of a target the resolver does not know", () => {
		expect(render("[[Missing]] and [[Home]]")).toBe(
			'<p>[[Missing]] and <a href="/wiki/home">Home</a></p>',
		);
	});

	test("keeps empty targets, empty labels and targets broken across lines", () => {
		expect(render("[[]] [[ ]] [[Home| ]] [[Ho\nme]]")).toBe(
			"<p>[[]] [[ ]] [[Home| ]] [[Ho\nme]]</p>",
		);
	});

	test("reaches emphasis, headings, list items, blockquotes and table cells", () => {
		expect(render("*see [[Home]]*")).toBe('<p><em>see <a href="/wiki/home">Home</a></em></p>');
		expect(render("## [[API]]")).toBe('<h2><a href="/wiki/api">API</a></h2>');
		expect(render("- [[Home]]")).toContain('<li><p><a href="/wiki/home">Home</a></p></li>');
		expect(render("> [[Home]]")).toBe(
			'<blockquote><p><a href="/wiki/home">Home</a></p></blockquote>',
		);
		expect(render("| a |\n| - |\n| [[Home]] |")).toContain(
			'<td><a href="/wiki/home">Home</a></td>',
		);
	});

	test("leaves inline code and code blocks as written", () => {
		expect(render("`[[Home]]`")).toBe("<p><code>[[Home]]</code></p>");
		expect(render("```\n[[Home]]\n```")).toContain("<code>[[Home]]\n</code>");
	});

	test("never puts a link inside an existing link or an a element", () => {
		expect(render("[go to [[Home]]](/elsewhere)")).toBe(
			'<p><a href="/elsewhere">go to [[Home]]</a></p>',
		);
		expect(render('<a href="/x">[[Home]]</a>')).toBe('<p><a href="/x">[[Home]]</a></p>');
	});

	test("leaves an image's alt text and a code-like element as written", () => {
		expect(render("![[[Home]]](/a.png)")).toBe('<p><img src="/a.png" alt="[[Home]]" /></p>');
		expect(render("<kbd>[[Home]]</kbd>")).toBe("<p><kbd>[[Home]]</kbd></p>");
	});

	test("reaches an inline element inside the paragraph once", () => {
		let calls = 0;
		let walked = unwrap(
			Markdown.walk(
				parse("<span>[[Home]]</span>"),
				wikiLinks({
					resolve(target) {
						calls += 1;
						return resolve(target);
					},
				}),
			),
		);
		expect(calls).toBe(1);
		expect(toHTML(walked)).toBe('<p><span><a href="/wiki/home">Home</a></span></p>');
	});

	test("positions the link, its label and the text around it in the source", () => {
		let walked = unwrap(Markdown.walk(parse("ab [[Home|go]] cd"), wikiLinks({ resolve })));
		let [before, link, after] = (walked.children[0] as MarkdownTypes.Paragraph).children;

		expect(before?.position).toEqual({
			start: { line: 1, column: 1, offset: 0 },
			end: { line: 1, column: 4, offset: 3 },
		});
		expect(link?.position).toEqual({
			start: { line: 1, column: 4, offset: 3 },
			end: { line: 1, column: 15, offset: 14 },
		});
		expect((link as MarkdownTypes.Link).children[0]?.position).toEqual({
			start: { line: 1, column: 11, offset: 10 },
			end: { line: 1, column: 13, offset: 12 },
		});
		expect(after?.position).toEqual({
			start: { line: 1, column: 15, offset: 14 },
			end: { line: 1, column: 18, offset: 17 },
		});
	});

	test("gives every piece the text node's position when an entity shortened its value", () => {
		let document = parse("&amp; [[Home]]");
		let text = (document.children[0] as MarkdownTypes.Paragraph).children[0];
		let walked = unwrap(Markdown.walk(document, wikiLinks({ resolve })));
		let [, link] = (walked.children[0] as MarkdownTypes.Paragraph).children;
		expect(link?.position).toEqual(text?.position);
	});

	test("shares a document with no wiki link", () => {
		let document = parse("# Title\n\nPlain [text] and [a](b).");
		expect(unwrap(Markdown.walk(document, wikiLinks({ resolve })))).toBe(document);
	});

	test("composes with other plugins in one walk", () => {
		let walked = unwrap(
			Markdown.walk(parse("## [[API]]"), Markdown.compose(headings(), wikiLinks({ resolve }))),
		);
		expect(toHTML(walked)).toBe('<h2 id="api"><a href="/wiki/api">API</a></h2>');
	});

	test("stringifies the links as markdown links", () => {
		let walked = unwrap(Markdown.walk(parse("See [[Home|start]]."), wikiLinks({ resolve })));
		expect(unwrap(Markdown.stringify(walked))).toBe("See [start](/wiki/home).\n");
	});
});
