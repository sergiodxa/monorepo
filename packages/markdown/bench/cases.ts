/**
 * Every case the markdown benchmarks time against marked, markdown-it, micromark, unified,
 * MDX, gray-matter and front-matter: source to HTML at three sizes, source to a tree, the
 * frontmatter alone, and components drawn into HTML. `bun run bench --only markdown`.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { BenchCase, Suite } from "@sdxc/bench";
import type { FunctionComponent, ReactNode } from "react";

import { evaluate } from "@mdx-js/mdx";
import * as s from "@remix-run/data-schema";
import { defineCase } from "@sdxc/bench";
import { unwrap } from "@sdxc/result";
import frontMatter from "front-matter";
import matter from "gray-matter";
import MarkdownIt from "markdown-it";
import { Lexer, marked } from "marked";
import { micromark } from "micromark";
import { gfm, gfmHtml } from "micromark-extension-gfm";
import { createElement } from "react";
import { renderToString } from "react-dom/server";
import * as runtime from "react/jsx-runtime";
import rehypeStringify from "rehype-stringify";
import remarkGfm from "remark-gfm";
import remarkParse from "remark-parse";
import remarkRehype from "remark-rehype";
import { unified } from "unified";

import type { HTMLOptions } from "../src/html/index.js";

import { toHTML } from "../src/html/index.js";
import { Markdown } from "../src/index.js";

import { article, componentArticle, FRONTMATTER } from "./documents.js";

/** Keeps one character of every rendered string observable, so a rope is flattened in the call. */
const SINK = { read: 0 };

const MARKDOWN_IT = new MarkdownIt();

const MICROMARK_OPTIONS = { extensions: [gfm()], htmlExtensions: [gfmHtml()] };

/** remark reading GFM, the tree unified's HTML pipeline starts from. */
const REMARK = unified().use(remarkParse).use(remarkGfm).freeze();

/** remark with GFM, rendered through rehype: unified's source-to-HTML pipeline. */
const UNIFIED_HTML = unified()
	.use(remarkParse)
	.use(remarkGfm)
	.use(remarkRehype)
	.use(rehypeStringify)
	.freeze();

/** The tags the component documents use, registered with the schemas their attributes follow. */
const TAG_OPTIONS = {
	tags: {
		callout: { attributes: s.object({ type: s.string() }) },
		badge: { content: "inline", attributes: s.object({ tone: s.string() }) },
	},
} satisfies Markdown.Options;

/**
 * @param value - An attribute value the tag's schema declared a string
 * @returns The string, or nothing for any other value
 */
function text(value: Markdown.AttributeValue | undefined): string {
	return typeof value === "string" ? value : "";
}

/** The two components as `toHTML` tag renderers. */
const HTML_TAGS: HTMLOptions = {
	tags: {
		callout: (tag) => `<aside class="callout ${text(tag.attributes.type)}">${tag.children}</aside>`,
		badge: (tag) => `<span class="badge ${text(tag.attributes.tone)}">${tag.children}</span>`,
	},
};

/** The same two components for React, as MDX receives them. */
const REACT_COMPONENTS = {
	Callout: (props: { type: string; children?: ReactNode }) =>
		createElement("aside", { className: `callout ${props.type}` }, props.children),
	Badge: (props: { tone: string; children?: ReactNode }) =>
		createElement("span", { className: `badge ${props.tone}` }, props.children),
};

/**
 * MDX reads GFM through remark-gfm, and runs the compiled document with React's runtime.
 * React's runtime types and MDX's own describe the same functions differently.
 */
const MDX_OPTIONS = {
	...runtime,
	remarkPlugins: [remarkGfm],
	baseUrl: import.meta.url,
} as unknown as Parameters<typeof evaluate>[1];

/** A tree a library built; trees differ in shape between libraries, so `verify` leaves them be. */
class Tree {
	constructor(readonly value: unknown) {}
}

/**
 * Runs `render` `times` times over `input`, reading a character of every result.
 *
 * @returns The last result, which `verify` compares
 */
function repeat(times: number, input: string, render: (input: string) => string): string {
	let output = "";
	for (let index = 0; index < times; index++) {
		output = render(input);
		SINK.read += output.charCodeAt(0);
	}
	return output;
}

/**
 * Source to HTML through each library, `times` times per call.
 *
 * @param name - The row's name
 * @param bytes - The smallest size of the generated document
 * @param times - How many renders one call makes, so a call lasts a few milliseconds
 */
function htmlCase(name: string, bytes: number, times: number): BenchCase {
	return defineCase({
		name,
		input: () => article(bytes),
		libraries: [
			{
				name: "@sdxc/markdown",
				run: (input) =>
					repeat(times, input, (source) => toHTML(unwrap(Markdown.parse(source)).document)),
			},
			{
				name: "marked",
				package: "marked",
				run: (input) => repeat(times, input, (source) => marked.parse(source, { async: false })),
			},
			{
				name: "markdown-it",
				package: "markdown-it",
				run: (input) => repeat(times, input, (source) => MARKDOWN_IT.render(source)),
			},
			{
				name: "micromark",
				package: "micromark",
				title: "micromark {version} + gfm",
				run: (input) => repeat(times, input, (source) => micromark(source, MICROMARK_OPTIONS)),
			},
			{
				name: "unified",
				package: "unified",
				title: "unified {version} (remark + rehype)",
				run: (input) => repeat(times, input, (source) => String(UNIFIED_HTML.processSync(source))),
			},
		],
	});
}

/** The 12 KB guide parsed into each library's own tree, ten times per call. */
const TREE_CASE: BenchCase = defineCase({
	name: "guide to a tree (12 KB) ×10",
	input: () => article(12_000),
	libraries: [
		{ name: "@sdxc/markdown", run: (input) => tree(input, (source) => Markdown.parse(source)) },
		{
			name: "marked",
			package: "marked",
			run: (input) => tree(input, (source) => Lexer.lex(source)),
		},
		{
			name: "markdown-it",
			package: "markdown-it",
			run: (input) => tree(input, (source) => MARKDOWN_IT.parse(source, {})),
		},
		{
			name: "unified",
			package: "unified",
			title: "unified {version} (remark + rehype)",
			run: (input) => tree(input, (source) => REMARK.parse(source)),
		},
	],
});

/**
 * Parses `input` ten times into a library's tree.
 *
 * @returns The last tree, marked so `verify` leaves it be
 */
function tree(input: string, parse: (source: string) => unknown): Tree {
	let output: unknown;
	for (let index = 0; index < 10; index++) output = parse(input);
	return new Tree(output);
}

/** How many times the frontmatter case reads its post's frontmatter in one call. */
const FRONTMATTERS = 1_000;

/** A post's YAML frontmatter read into an object, the body left unparsed. */
const FRONTMATTER_CASE: BenchCase = defineCase({
	name: `frontmatter of a post ×${FRONTMATTERS.toLocaleString("en-US")}`,
	input: () => JSON.parse(JSON.stringify(`${FRONTMATTER}\n\n${article(1_500)}`)) as string,
	libraries: [
		{
			name: "@sdxc/markdown",
			run: (input) => frontmatters(() => unwrap(Markdown.frontmatter(input)).frontmatter),
		},
		{
			name: "gray-matter",
			package: "gray-matter",
			run: (input) => frontmatters(() => matter(input, {}).data),
		},
		{
			name: "front-matter",
			package: "front-matter",
			run: (input) => frontmatters(() => frontMatter(input).attributes),
		},
	],
});

/**
 * Reads the frontmatter `FRONTMATTERS` times; gray-matter is handed options on every call,
 * which turns off its cache of earlier answers.
 *
 * @returns The last frontmatter, which `verify` compares
 */
function frontmatters(read: () => unknown): unknown {
	let output: unknown;
	for (let index = 0; index < FRONTMATTERS; index++) output = read();
	return output;
}

/** How many times the components case renders its post in one call. */
const COMPONENT_RENDERS = 50;

/** A post whose sections each draw an inline and a block component, rendered to HTML ×50. */
const COMPONENTS_CASE: BenchCase = defineCase({
	name: `post with components to HTML (1.5 KB) ×${COMPONENT_RENDERS}`,
	input: () => componentArticle(1_500),
	libraries: [
		{
			name: "@sdxc/markdown",
			run: ({ markdown }) =>
				repeat(COMPONENT_RENDERS, markdown, (source) =>
					toHTML(unwrap(Markdown.parse(source, TAG_OPTIONS)).document, HTML_TAGS),
				),
		},
		{
			name: "@mdx-js/mdx",
			package: "@mdx-js/mdx",
			title: "@mdx-js/mdx {version} + React",
			run: async ({ mdx }) => {
				let output = "";
				for (let index = 0; index < COMPONENT_RENDERS; index++) {
					let content = (await evaluate(mdx, MDX_OPTIONS)).default as unknown as FunctionComponent<{
						components: typeof REACT_COMPONENTS;
					}>;
					output = renderToString(createElement(content, { components: REACT_COMPONENTS }));
					SINK.read += output.charCodeAt(0);
				}
				return output;
			},
		},
	],
});

/** Character references each library may choose for the same character. */
const ENTITIES: Record<string, string> = {
	"&#x3C;": "&lt;",
	"&#x3E;": "&gt;",
	"&#x26;": "&amp;",
	"&#x22;": '"',
	"&quot;": '"',
	"&#x27;": "'",
	"&#39;": "'",
};

/**
 * HTML brought to one form. Whitespace between tags, how a void element closes, which
 * reference spells a character, and `start="1"` on a list mean the same document; the
 * `md-` classes this package adds for stylesheets, and the language class it repeats on
 * `<pre>`, are removed so the elements compare as the rivals write them.
 */
function normalize(html: string): string {
	return html
		.replaceAll(/ class="([^"]*)"/g, (_, names: string) => {
			let kept = names.split(" ").filter((name) => !name.startsWith("md-"));
			return kept.length > 0 ? ` class="${kept.join(" ")}"` : "";
		})
		.replaceAll(/<pre class="language-[^"]*">/g, "<pre>")
		.replaceAll(/<ol start="1">/g, "<ol>")
		.replaceAll(/\s*\/>/g, ">")
		.replaceAll(/>\s+</g, "><")
		.replaceAll(
			/&#x3C;|&#x3E;|&#x26;|&#x22;|&quot;|&#x27;|&#39;/g,
			(entity) => ENTITIES[entity] ?? entity,
		)
		.trim();
}

/**
 * HTML compares in its normalized form and frontmatter as JSON; trees differ in shape
 * between libraries, so their rows are left to the HTML rows to prove.
 */
function verify(output: unknown, reference: unknown): string | undefined {
	if (output instanceof Tree || reference instanceof Tree) return undefined;
	if (typeof output === "string" && typeof reference === "string") {
		if (normalize(output) === normalize(reference)) return undefined;
		return "renders different HTML";
	}
	if (JSON.stringify(output) === JSON.stringify(reference)) return undefined;
	return "reads a different frontmatter";
}

export const SUITE: Suite = {
	layout: "tables",
	cases: [
		htmlCase("post to HTML (1.5 KB) ×100", 1_500, 100),
		htmlCase("guide to HTML (12 KB) ×10", 12_000, 10),
		htmlCase("reference page to HTML (130 KB)", 130_000, 1),
		TREE_CASE,
		FRONTMATTER_CASE,
		COMPONENTS_CASE,
	],
	verify,
};
