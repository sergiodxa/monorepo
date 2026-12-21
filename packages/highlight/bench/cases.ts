/**
 * Every case the highlight benchmarks time against Prism, highlight.js and Shiki: source to
 * markup in each language at a snippet's, a file's and a large file's size, source to tokens,
 * and a Markdown post with every fence painted. `bun run bench --only highlight`.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { BenchCase, LibraryDefinition, Suite } from "@sdxc/bench";
import type { HighlighterCore, ThemedToken } from "shiki/core";

import { defineCase } from "@sdxc/bench";
import { Markdown } from "@sdxc/markdown";
import { toHTML } from "@sdxc/markdown/html";
import { unwrap } from "@sdxc/result";
import rehypeShikiFromHighlighter from "@shikijs/rehype/core";
import hljs from "highlight.js/lib/core";
import hljsBash from "highlight.js/lib/languages/bash";
import hljsCss from "highlight.js/lib/languages/css";
import hljsJson from "highlight.js/lib/languages/json";
import hljsTypeScript from "highlight.js/lib/languages/typescript";
import hljsXml from "highlight.js/lib/languages/xml";
import Prism from "prismjs";
import rehypeHighlight from "rehype-highlight";
import rehypePrism from "rehype-prism-plus";
import rehypeStringify from "rehype-stringify";
import remarkParse from "remark-parse";
import remarkRehype from "remark-rehype";
import { createHighlighterCore } from "shiki/core";
import { createJavaScriptRegexEngine } from "shiki/engine/javascript";
import { unified } from "unified";

import type { Token } from "../src/index.js";

import { highlight, tokenize } from "../src/index.js";
import { highlight as paint } from "../src/markdown.js";

import { BLOCKS, jsonDocument, post, repeatToLines } from "./sources.js";

import "prismjs/components/prism-typescript.js";
import "prismjs/components/prism-jsx.js";
import "prismjs/components/prism-tsx.js";
import "prismjs/components/prism-json.js";
import "prismjs/components/prism-bash.js";

hljs.registerLanguage("typescript", hljsTypeScript);
hljs.registerLanguage("css", hljsCss);
hljs.registerLanguage("xml", hljsXml);
hljs.registerLanguage("json", hljsJson);
hljs.registerLanguage("bash", hljsBash);

/** Keeps one character of every rendered string observable, so a rope is flattened in the call. */
const SINK = { read: 0 };

/** The theme Shiki paints with; its colours do not change the work. */
const SHIKI_THEME = "github-light";

/** The one Shiki highlighter, on its JavaScript regex engine, once a process has built it. */
const SHIKI: { highlighter?: HighlighterCore } = {};

/**
 * Builds the Shiki highlighter with every grammar the rows read and the theme preloaded, so the
 * first call (a warmup call) pays for loading and later calls time highlighting alone.
 */
async function shiki(): Promise<HighlighterCore> {
	SHIKI.highlighter ??= await createHighlighterCore({
		themes: [import("shiki/themes/github-light.mjs")],
		langs: [
			import("shiki/langs/typescript.mjs"),
			import("shiki/langs/tsx.mjs"),
			import("shiki/langs/css.mjs"),
			import("shiki/langs/html.mjs"),
			import("shiki/langs/json.mjs"),
			import("shiki/langs/shellscript.mjs"),
		],
		engine: createJavaScriptRegexEngine(),
	});
	return SHIKI.highlighter;
}

/**
 * Runs `work` with the Shiki highlighter: synchronously once it exists, after loading it on
 * the first call.
 */
function withShiki<T>(work: (highlighter: HighlighterCore) => T): T | Promise<T> {
	if (SHIKI.highlighter) return work(SHIKI.highlighter);
	return shiki().then(work);
}

/** The names each library knows a row's language by. */
interface Language {
	sdxc: string;
	prism: string;
	hljs: string;
	shiki: string;
}

const LANGUAGES: Record<keyof typeof BLOCKS | "json", Language> = {
	ts: { sdxc: "ts", prism: "typescript", hljs: "typescript", shiki: "typescript" },
	tsx: { sdxc: "tsx", prism: "tsx", hljs: "typescript", shiki: "tsx" },
	css: { sdxc: "css", prism: "css", hljs: "css", shiki: "css" },
	html: { sdxc: "html", prism: "markup", hljs: "xml", shiki: "html" },
	json: { sdxc: "json", prism: "json", hljs: "json", shiki: "json" },
	sh: { sdxc: "sh", prism: "bash", hljs: "bash", shiki: "shellscript" },
};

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
 * Source to markup in one language through each library, `times` times per call.
 *
 * @param name - The row's name
 * @param language - The language the source is written in
 * @param input - Builds the source
 * @param times - How many highlights one call makes, so a call lasts a few milliseconds
 */
function markupCase(
	name: string,
	language: keyof typeof LANGUAGES,
	input: () => string,
	times: number,
): BenchCase {
	let names = LANGUAGES[language];
	let libraries: LibraryDefinition<string>[] = [
		{
			name: "@sdxc/highlight",
			run: (code) => repeat(times, code, (source) => highlight(source, names.sdxc)),
		},
		{
			name: "prismjs",
			package: "prismjs",
			run: (code) =>
				repeat(times, code, (source) => {
					let grammar = Prism.languages[names.prism];
					if (!grammar) throw new Error(`Prism has no ${names.prism} grammar`);
					return Prism.highlight(source, grammar, names.prism);
				}),
		},
		{
			name: "highlight.js",
			package: "highlight.js",
			run: (code) =>
				repeat(
					times,
					code,
					(source) => hljs.highlight(source, { language: names.hljs, ignoreIllegals: true }).value,
				),
		},
		{
			name: "shiki",
			package: "shiki",
			title: "shiki {version} (JS engine)",
			run: (code) =>
				withShiki((highlighter) =>
					repeat(times, code, (source) =>
						highlighter.codeToHtml(source, { lang: names.shiki, theme: SHIKI_THEME }),
					),
				),
		},
	];
	return defineCase({ name, input, libraries });
}

/** A library's own token list, with how to read the source text back out of it. */
class Tokens {
	constructor(
		readonly value: unknown,
		readonly text: () => string,
	) {}
}

/** The text of a Prism token stream, nested tokens included. */
function prismText(stream: Prism.TokenStream): string {
	if (typeof stream === "string") return stream;
	if (Array.isArray(stream)) return stream.map((item) => prismText(item)).join("");
	return prismText(stream.content);
}

/** How many times the tokens case tokenizes its file in one call. */
const TOKEN_PASSES = 10;

/** A 300-line TypeScript file to tokens, the form a caller renders as components. */
const TOKENS_CASE: BenchCase = defineCase({
	name: "TypeScript file (300 lines) to tokens ×10",
	input: () => repeatToLines(BLOCKS.ts, 300),
	libraries: [
		{
			name: "@sdxc/highlight",
			run: (code) => {
				let tokens: Token[] = [];
				for (let index = 0; index < TOKEN_PASSES; index++) tokens = tokenize(code, "ts");
				return new Tokens(tokens, () => tokens.map((token) => token.value).join(""));
			},
		},
		{
			name: "prismjs",
			package: "prismjs",
			run: (code) => {
				let grammar = Prism.languages.typescript;
				if (!grammar) throw new Error("Prism has no typescript grammar");
				let tokens: Prism.TokenStream = [];
				for (let index = 0; index < TOKEN_PASSES; index++) tokens = Prism.tokenize(code, grammar);
				return new Tokens(tokens, () => prismText(tokens));
			},
		},
		{
			name: "shiki",
			package: "shiki",
			title: "shiki {version} (JS engine)",
			run: (code) =>
				withShiki((highlighter) => {
					let lines: ThemedToken[][] = [];
					for (let index = 0; index < TOKEN_PASSES; index++) {
						lines = highlighter.codeToTokensBase(code, { lang: "typescript", theme: SHIKI_THEME });
					}
					return new Tokens(lines, () =>
						lines.map((line) => line.map((token) => token.content).join("")).join("\n"),
					);
				}),
		},
	],
});

/** Builds a processor on the first call and keeps it, so the warmup pays for building it. */
function once<T>(build: () => T): () => T {
	let built: T | undefined;
	return () => (built ??= build());
}

/** Markdown to HTML through remark and rehype, with highlight.js painting the fences. */
const UNIFIED_HIGHLIGHT = once(() =>
	unified()
		.use(remarkParse)
		.use(remarkRehype)
		.use(rehypeHighlight, { detect: false })
		.use(rehypeStringify)
		.freeze(),
);

/** Markdown to HTML through remark and rehype, with Prism (as refractor) painting the fences. */
const UNIFIED_PRISM = once(() =>
	unified().use(remarkParse).use(remarkRehype).use(rehypePrism).use(rehypeStringify).freeze(),
);

/** How many times the post case renders its post in one call. */
const POST_PASSES = 10;

/** The unified pipeline with Shiki's rehype plugin, built once the highlighter exists. */
const UNIFIED_SHIKI: { processor?: ReturnType<typeof UNIFIED_PRISM> } = {};

/** A long post with fences in six languages to HTML, every fence painted. */
const POST_CASE: BenchCase = defineCase({
	name: "blog post (12 fences) to HTML ×10",
	input: () => post(),
	libraries: [
		{
			name: "@sdxc/highlight",
			title: "@sdxc/highlight + @sdxc/markdown",
			run: (input) =>
				repeat(POST_PASSES, input, (source) => {
					let document = unwrap(Markdown.parse(source)).document;
					return toHTML(unwrap(Markdown.walk(document, paint)));
				}),
		},
		{
			name: "rehype-prism-plus",
			package: "rehype-prism-plus",
			title: "rehype-prism-plus {version} + unified",
			run: (input) =>
				repeat(POST_PASSES, input, (source) => String(UNIFIED_PRISM().processSync(source))),
		},
		{
			name: "rehype-highlight",
			package: "rehype-highlight",
			title: "rehype-highlight {version} + unified",
			run: (input) =>
				repeat(POST_PASSES, input, (source) => String(UNIFIED_HIGHLIGHT().processSync(source))),
		},
		{
			name: "@shikijs/rehype",
			package: "@shikijs/rehype",
			title: "@shikijs/rehype {version} (JS engine) + unified",
			run: (input) =>
				withShiki((highlighter) => {
					UNIFIED_SHIKI.processor ??= unified()
						.use(remarkParse)
						.use(remarkRehype)
						.use(rehypeShikiFromHighlighter, highlighter, { theme: SHIKI_THEME })
						.use(rehypeStringify)
						.freeze();
					let processor = UNIFIED_SHIKI.processor;
					return repeat(POST_PASSES, input, (source) => String(processor.processSync(source)));
				}),
		},
	],
});

/** Decodes the entities the libraries write, once each, so `&amp;lt;` stays `&lt;`. */
function decode(text: string): string {
	return text.replaceAll(/&(?:amp|lt|gt|quot|#x[\da-f]+|#\d+);/gi, (entity) => {
		if (entity === "&amp;") return "&";
		if (entity === "&lt;") return "<";
		if (entity === "&gt;") return ">";
		if (entity === "&quot;") return '"';
		let hex = entity[2] === "x" || entity[2] === "X";
		return String.fromCodePoint(Number.parseInt(entity.slice(hex ? 3 : 2, -1), hex ? 16 : 10));
	});
}

/** The text between a block's tags, whose quoted attributes may hold `>`. */
function textBetweenTags(block: string): string {
	let pieces = block.matchAll(/<(?:[^>"']|"[^"]*"|'[^']*')*>|([^<]+|<)/g);
	return Array.from(pieces, (piece) => piece[1] ?? "").join("");
}

/**
 * The text a reader sees in a library's markup: inside each `<pre>` when the markup is a
 * page, the whole markup when it is a fragment, with tags dropped, entities decoded, and the newline that ends a block left out, which Shiki drops.
 */
function visibleCode(markup: string): string {
	let blocks = [...markup.matchAll(/<pre[^>]*>([\s\S]*?)<\/pre>/g)].map((match) => match[1] ?? "");
	return (blocks.length > 0 ? blocks : [markup])
		.map((block) => decode(textBetweenTags(block)).replace(/\n+$/, ""))
		.join("\n---\n");
}

export const SUITE: Suite = {
	layout: "tables",
	cases: [
		markupCase("TypeScript snippet (10 lines) ×300", "ts", () => repeatToLines(BLOCKS.ts, 10), 300),
		markupCase("TypeScript file (300 lines) ×10", "ts", () => repeatToLines(BLOCKS.ts, 300), 10),
		markupCase("TypeScript file (3,000 lines)", "ts", () => repeatToLines(BLOCKS.ts, 3_000), 1),
		markupCase("TSX component (30 lines) ×50", "tsx", () => repeatToLines(BLOCKS.tsx, 30), 50),
		markupCase("CSS stylesheet (300 lines) ×10", "css", () => repeatToLines(BLOCKS.css, 300), 10),
		markupCase("HTML page (25 lines) ×50", "html", () => repeatToLines(BLOCKS.html, 25), 50),
		markupCase("JSON document (40 KB) ×10", "json", () => jsonDocument(150), 10),
		markupCase("shell script (25 lines) ×200", "sh", () => repeatToLines(BLOCKS.sh, 25), 200),
		TOKENS_CASE,
		POST_CASE,
	],
	verify(output, reference) {
		if (output instanceof Tokens && reference instanceof Tokens) {
			return output.text() === reference.text() ? undefined : "tokens lose source text";
		}
		if (typeof output !== "string" || typeof reference !== "string") return undefined;
		return visibleCode(output) === visibleCode(reference) ? undefined : "different text";
	},
};
