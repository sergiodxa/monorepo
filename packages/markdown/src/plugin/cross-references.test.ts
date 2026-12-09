/**
 * Tests cross-references end to end: what each syntax recognizes while the document
 * parses, what stays text (code, links, escapes, words), the list the parse returns,
 * and the visitor that links each reference through its syntax's URL or the caller's.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import { describe, expect, expectTypeOf, test } from "vitest";

import { toHTML } from "../html/index.js";
import { Markdown } from "../index.js";
import { toPlainText } from "../plain/index.js";

import {
	crossReferences,
	custom,
	github,
	gitlab,
	linear,
	referenceMatcher,
	wiki,
} from "./cross-references.js";
import { headings } from "./headings.js";

/**
 * @param source - Markdown to parse
 * @param syntax - The syntaxes to recognize
 * @returns The parse result, failing the test when the parse fails
 */
function parse<const Syntax extends readonly Markdown.CrossReferenceSyntax[]>(
	source: string,
	syntax: Syntax,
) {
	let parsed = Markdown.parse(source, { crossReferences: syntax });
	if (parsed.status === "failure") throw parsed.error;
	return parsed.data;
}

/**
 * @param source - Markdown to parse
 * @param syntax - The syntaxes to recognize
 * @returns What each reference was written as, in source order
 */
function written(source: string, syntax: readonly Markdown.CrossReferenceSyntax[]): string[] {
	return parse(source, syntax).crossReferences.map((reference) => reference.written);
}

/**
 * @param source - Markdown to parse, walk with the syntaxes' own URLs, and render
 * @param syntax - The syntaxes to recognize and link
 * @returns The rendered HTML
 */
function render(source: string, syntax: readonly Markdown.CrossReferenceSyntax[]): string {
	let walked = Markdown.walk(parse(source, syntax).document, crossReferences(syntax));
	if (walked.status === "failure") throw walked.error;
	return toHTML(walked.data);
}

describe("parsing", () => {
	test("finds nothing and changes nothing without syntaxes", () => {
		let parsed = Markdown.parse("Fixes #12, thanks @ana");
		if (parsed.status === "failure") throw parsed.error;

		expect(parsed.data.crossReferences).toEqual([]);
		expect(parsed.data.document.children[0]).toMatchObject({
			children: [{ type: "text", value: "Fixes #12, thanks @ana" }],
		});
	});

	test("turns each match into a node positioned where it was written", () => {
		let { document } = parse("Fixes #12, thanks @ana", [github({ repository: "acme/app" })]);
		let paragraph = document.children[0];
		if (paragraph?.type !== "paragraph") throw new Error("Expected a paragraph");

		expect(paragraph.children.map((node) => node.type)).toEqual([
			"text",
			"crossReference",
			"text",
			"crossReference",
		]);
		expect(paragraph.children[1]).toEqual({
			type: "crossReference",
			source: "github",
			kind: "issue",
			written: "#12",
			fields: { owner: "acme", repo: "app", number: 12 },
			position: {
				start: { line: 1, column: 7, offset: 6 },
				end: { line: 1, column: 10, offset: 9 },
			},
		});
		expect(paragraph.children[3]).toMatchObject({
			written: "@ana",
			position: { start: { offset: 18 }, end: { offset: 22 } },
		});
	});

	test("lists every reference in source order, nested blocks included", () => {
		let found = parse("- #1\n  - #2\n\n> #3\n\n#4", [github()]).crossReferences;

		expect(found.map((reference) => reference.written)).toEqual(["#1", "#2", "#3", "#4"]);
		expect(found[0]).toMatchObject({ source: "github", kind: "issue", number: 1 });
	});

	test("finds references in headings, emphasis, table cells and inline tags", () => {
		let source = "# Release #1\n\n*see #2*\n\n| a |\n| - |\n| #3 |";

		expect(written(source, [github()])).toEqual(["#1", "#2", "#3"]);
	});

	test("leaves code, links, image text and autolinks as written", () => {
		let source = "`#1` [#2](/x) ![#3](/y.png) <https://example.com/#4> https://example.com/#5";

		expect(written(source, [github()])).toEqual([]);
	});

	test("leaves a reference written through an escape or an entity as text", () => {
		expect(written(String.raw`\#12 and &#35;13 and #14`, [github()])).toEqual(["#14"]);
	});

	test("reads the character before a node, so a reference glued to a word stays text", () => {
		expect(written("a#1 **b**#2 `c`#3 x@ana user@example.com", [github()])).toEqual([]);
		expect(written("(#1) #2.", [github()])).toEqual(["#1", "#2"]);
	});

	test("lets an earlier syntax win where two claim the same characters", () => {
		let found = parse("#7", [gitlab({ project: "acme/app" }), github()]).crossReferences;

		expect(found).toMatchObject([{ source: "gitlab", kind: "issue", number: 7 }]);
	});

	test("writes the document back as it was written", () => {
		let source = 'Fixes !412 and ENG-381, see ~"needs docs" and @ana\n';
		let { document } = parse(source, [gitlab({ project: "acme/app" }), linear({ teams: ["ENG"] })]);
		let written = Markdown.stringify(document);
		if (written.status === "failure") throw written.error;

		expect(written.data).toBe(source);
	});

	test("draws an unlinked reference as its written text", () => {
		let { document } = parse("Fixes #12 & more", [github()]);

		expect(toHTML(document)).toBe("<p>Fixes #12 &amp; more</p>");
		expect(toPlainText(document)).toBe("Fixes #12 & more");
	});
});

describe("github", () => {
	test("recognizes issues, cross-repository issues, users and commits", () => {
		let found = parse("#1 acme/lib#2 @ana acme/lib@a1b2c3d 3f9c2a1e deadbeef 1234567", [
			github({ repository: "acme/app" }),
		]).crossReferences;

		expect(found).toMatchObject([
			{ kind: "issue", owner: "acme", repo: "app", number: 1 },
			{ kind: "issue", owner: "acme", repo: "lib", number: 2 },
			{ kind: "user", name: "ana" },
			{ kind: "commit", owner: "acme", repo: "lib", sha: "a1b2c3d" },
			{ kind: "commit", owner: "acme", repo: "app", sha: "3f9c2a1e" },
		]);
	});

	test("recognizes only the kinds asked for", () => {
		expect(written("#1 @ana a1b2c3d", [github({ kinds: ["user"] })])).toEqual(["@ana"]);
	});

	test("links to github.com, and keeps a bare issue as text with no repository", () => {
		expect(render("#1 acme/lib#2 @ana", [github()])).toBe(
			'<p>#1 <a href="https://github.com/acme/lib/issues/2">acme/lib#2</a> ' +
				'<a href="https://github.com/ana">@ana</a></p>',
		);
	});
});

describe("gitlab", () => {
	test("recognizes every kind, with and without a project path", () => {
		let found = parse(
			'#1 !2 &3 $4 %v1.0 %"Q3 launch" ~bug ~"needs docs" ~priority::high @ana a1b2c3d ' +
				"group/sub/app#5 group/app!6 group/sub&7 group/app@b2c3d4e",
			[gitlab({ project: "acme/app" })],
		).crossReferences;

		expect(found).toMatchObject([
			{ kind: "issue", project: "acme/app", number: 1 },
			{ kind: "mergeRequest", project: "acme/app", number: 2 },
			{ kind: "epic", group: "acme", number: 3 },
			{ kind: "snippet", project: "acme/app", number: 4 },
			{ kind: "milestone", name: "v1.0" },
			{ kind: "milestone", name: "Q3 launch" },
			{ kind: "label", name: "bug" },
			{ kind: "label", name: "needs docs" },
			{ kind: "label", name: "priority::high" },
			{ kind: "user", name: "ana" },
			{ kind: "commit", project: "acme/app", sha: "a1b2c3d" },
			{ kind: "issue", project: "group/sub/app", number: 5 },
			{ kind: "mergeRequest", project: "group/app", number: 6 },
			{ kind: "epic", group: "group/sub", number: 7 },
			{ kind: "commit", project: "group/app", sha: "b2c3d4e" },
		]);
	});

	test("links to the instance it was given", () => {
		expect(render("!2", [gitlab({ project: "acme/app", host: "https://git.acme.com/" })])).toBe(
			'<p><a href="https://git.acme.com/acme/app/-/merge_requests/2">!2</a></p>',
		);
	});

	test("trims a host made of many slashes in linear time", () => {
		let host = `https://git.acme.com${"/".repeat(100_000)}x`;
		let started = performance.now();
		gitlab({ project: "acme/app", host });
		expect(performance.now() - started).toBeLessThan(100);
		expect(render("!2", [gitlab({ project: "acme/app", host: "https://git.acme.com///" })])).toBe(
			'<p><a href="https://git.acme.com/acme/app/-/merge_requests/2">!2</a></p>',
		);
	});
});

describe("linear", () => {
	test("recognizes only the team keys given", () => {
		expect(
			written("ENG-381 OPS-2 UTF-8 eng-4 XENG-5", [linear({ teams: ["ENG", "OPS"] })]),
		).toEqual(["ENG-381", "OPS-2"]);
	});

	test("links into the workspace, and keeps issues as text without one", () => {
		expect(render("ENG-1", [linear({ teams: ["ENG"], workspace: "acme" })])).toBe(
			'<p><a href="https://linear.app/acme/issue/ENG-1">ENG-1</a></p>',
		);
		expect(render("ENG-1", [linear({ teams: ["ENG"] })])).toBe("<p>ENG-1</p>");
	});
});

describe("wiki", () => {
	let SYNTAX = [wiki()] as const;

	/** The pages the wiki has; any other target stays as written. */
	let PAGES = new Map([
		["Home", "/wiki/home"],
		["Getting Started", "/wiki/getting-started"],
		["API", "/wiki/api"],
	]);

	/**
	 * @param source - Markdown to parse with `<a>`, `<kbd>` and `<span>` allowed, walk and render
	 * @returns The rendered HTML, linking only the pages the wiki has
	 */
	function renderWiki(source: string): string {
		let parsed = Markdown.parse(source, {
			crossReferences: SYNTAX,
			html: { a: ["href"], kbd: [], span: [] },
		});
		if (parsed.status === "failure") throw parsed.error;
		let walked = Markdown.walk(
			parsed.data.document,
			crossReferences(SYNTAX, { href: (page) => PAGES.get(page.target) }),
		);
		if (walked.status === "failure") throw walked.error;
		return toHTML(walked.data);
	}

	test("lists every page the document names, so a lookup can run before the walk", () => {
		expect(
			parse("See [[Home]] and [[ API | the reference ]].", SYNTAX).crossReferences,
		).toMatchObject([
			{ source: "wiki", kind: "page", target: "Home", label: "Home", written: "[[Home]]" },
			{ kind: "page", target: "API", label: "the reference" },
		]);
	});

	test("shows the label in a linked page, and the target without one", () => {
		expect(renderWiki("[[Home]], [[Getting Started|the guide]] and [[Home|back]]")).toBe(
			'<p><a href="/wiki/home">Home</a>, <a href="/wiki/getting-started">the guide</a> and ' +
				'<a href="/wiki/home">back</a></p>',
		);
	});

	test("keeps a page with no URL as written", () => {
		expect(renderWiki("[[Missing]] and [[Home]]")).toBe(
			'<p>[[Missing]] and <a href="/wiki/home">Home</a></p>',
		);
	});

	test("links through its own href when the walk gives none", () => {
		let syntax = [wiki({ href: ({ target }) => `/w/${target}` })];

		expect(render("[[Home|start]]", syntax)).toBe('<p><a href="/w/Home">start</a></p>');
	});

	test("keeps empty targets, empty labels and targets broken across lines as text", () => {
		expect(written("[[]] [[ ]] [[Home| ]] [[Ho\nme]]", SYNTAX)).toEqual([]);
	});

	test("reaches headings, lists, blockquotes, table cells and inline elements", () => {
		expect(renderWiki("## [[API]]")).toBe('<h2><a href="/wiki/api">API</a></h2>');
		expect(renderWiki("- [[Home]]")).toContain('<li><p><a href="/wiki/home">Home</a></p></li>');
		expect(renderWiki("> [[Home]]")).toContain('<a href="/wiki/home">Home</a>');
		expect(renderWiki("| a |\n| - |\n| [[API\\|ref]] |")).toContain(
			'<td><a href="/wiki/api">ref</a></td>',
		);
		expect(renderWiki("<span>[[Home]]</span>")).toBe(
			'<p><span><a href="/wiki/home">Home</a></span></p>',
		);
	});

	test("leaves code, links, image text and code-like elements as written", () => {
		expect(renderWiki("`[[Home]]`")).toBe("<p><code>[[Home]]</code></p>");
		expect(renderWiki("[go to [[Home]]](/elsewhere)")).toBe(
			'<p><a href="/elsewhere">go to [[Home]]</a></p>',
		);
		expect(renderWiki("![[[Home]]](/a.png)")).toBe('<p><img src="/a.png" alt="[[Home]]" /></p>');
		expect(renderWiki("<kbd>[[Home]]</kbd>")).toBe("<p><kbd>[[Home]]</kbd></p>");
	});

	test("gives a heading the id of the label once the pages are linked before the ids", () => {
		let document = parse("## [[API|Reference]]", SYNTAX).document;
		let linked = Markdown.walk(document, crossReferences(SYNTAX, { href: () => "/wiki/api" }));
		if (linked.status === "failure") throw linked.error;
		let walked = Markdown.walk(linked.data, headings());
		if (walked.status === "failure") throw walked.error;

		expect(toHTML(walked.data)).toBe('<h2 id="reference"><a href="/wiki/api">Reference</a></h2>');
	});

	test("writes the document back as written, and a linked page as a markdown link", () => {
		let { document } = parse("See [[Home|start]].\n", SYNTAX);
		let walked = Markdown.walk(document, crossReferences(SYNTAX, { href: () => "/wiki/home" }));
		if (walked.status === "failure") throw walked.error;

		expect(Markdown.stringify(document)).toMatchObject({ data: "See [[Home|start]].\n" });
		expect(Markdown.stringify(walked.data)).toMatchObject({ data: "See [start](/wiki/home).\n" });
	});
});

describe("custom", () => {
	test("reads the first group as `value` by default", () => {
		let syntax = custom({
			kind: "incident",
			pattern: /\bINC-(\d+)\b/,
			href: ({ value }) => `/incidents/${value}`,
		});

		expect(render("After INC-17.", [syntax])).toBe(
			'<p>After <a href="/incidents/17">INC-17</a>.</p>',
		);
	});

	test("takes the fields its own `read` returns", () => {
		let syntax = custom({
			kind: "rfc",
			source: "ietf",
			pattern: /\bRFC (\d+)\b/,
			read: (match) => ({ number: Number(match[1]) }),
		});

		expect(parse("See RFC 9110.", [syntax]).crossReferences).toMatchObject([
			{ source: "ietf", kind: "rfc", number: 9110, written: "RFC 9110" },
		]);
	});
});

describe("crossReferences", () => {
	let SYNTAX = [
		gitlab({ project: "acme/app" }),
		linear({ teams: ["ENG"] }),
		custom({ kind: "incident", pattern: /\bINC-(\d+)\b/ }),
	] as const;

	test("types the reference from the syntaxes it was given", () => {
		crossReferences(SYNTAX, {
			href(reference) {
				expectTypeOf(reference.kind).toEqualTypeOf<
					| "issue"
					| "mergeRequest"
					| "epic"
					| "snippet"
					| "milestone"
					| "label"
					| "user"
					| "commit"
					| "incident"
				>();
				if (reference.kind === "label") expectTypeOf(reference.name).toEqualTypeOf<string>();
				if (reference.kind === "incident") expectTypeOf(reference.value).toEqualTypeOf<string>();
				return undefined;
			},
		});
		expectTypeOf(parse("", SYNTAX).crossReferences[0]?.written).toEqualTypeOf<string | undefined>();
	});

	test("replaces every syntax's URL with the caller's, keeping text where it answers nothing", () => {
		let { document } = parse("!2 ENG-3 INC-4", SYNTAX);
		let walked = Markdown.walk(
			document,
			crossReferences(SYNTAX, {
				href: (reference) =>
					reference.kind === "mergeRequest" ? `/mr/${reference.number}` : undefined,
			}),
		);
		if (walked.status === "failure") throw walked.error;

		expect(toHTML(walked.data)).toBe('<p><a href="/mr/2">!2</a> ENG-3 INC-4</p>');
	});

	test("keeps a node no syntax in the list claims as text", () => {
		let { document } = parse("#1 ENG-2", [
			github({ repository: "a/b" }),
			linear({ teams: ["ENG"] }),
		]);
		let walked = Markdown.walk(
			document,
			crossReferences([github({ repository: "a/b" })], { href: () => "/x" }),
		);
		if (walked.status === "failure") throw walked.error;

		expect(toHTML(walked.data)).toBe('<p><a href="/x">#1</a> ENG-2</p>');
	});
});

describe("referenceMatcher", () => {
	test("finds what the parse finds in the same prose, with offsets and typed fields", () => {
		let syntax = [github({ repository: "acme/app" }), linear({ teams: ["ENG"] })] as const;
		let source = "Fixes #12 and acme/api#3, see ENG-381 by @octo";
		let find = referenceMatcher(syntax);
		let found = find(source);

		expect(found.map((each) => each.written)).toEqual(written(source, syntax));
		expect(found[0]).toEqual({
			kind: "issue",
			owner: "acme",
			repo: "app",
			number: 12,
			source: "github",
			written: "#12",
			start: 6,
			end: 9,
		});
		expectTypeOf(found[0]!.source).toEqualTypeOf<"github" | "linear">();
	});

	test("reads the character before the string as the parse reads the one before a node", () => {
		let find = referenceMatcher([github()]);
		expect(find("#12", "x")).toEqual([]);
		expect(find("#12", " ").map((each) => each.written)).toEqual(["#12"]);
	});

	test("keeps an earlier syntax over an overlapping later one", () => {
		let find = referenceMatcher([wiki(), github()]);
		expect(find("[[#1]] #2").map((each) => each.source)).toEqual(["wiki", "github"]);
	});
});
