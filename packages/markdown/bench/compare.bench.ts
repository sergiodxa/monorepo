/**
 * Throughput of this package against the Markdown parsers people reach for, on the
 * same documents: source to a tree, source to HTML, and source back to Markdown.
 * Run with `vp test bench --run --project packages packages/markdown/bench`.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import Markdoc from "@markdoc/markdoc";
import { unwrap } from "@sdxc/result";
import * as commonmark from "commonmark";
import MarkdownIt from "markdown-it";
import { Lexer, marked } from "marked";
import { micromark } from "micromark";
import { gfm, gfmHtml } from "micromark-extension-gfm";
import rehypeRaw from "rehype-raw";
import rehypeSanitize from "rehype-sanitize";
import rehypeStringify from "rehype-stringify";
import remarkDirective from "remark-directive";
import remarkFrontmatter from "remark-frontmatter";
import remarkGfm from "remark-gfm";
import { remarkAlert } from "remark-github-blockquote-alert";
import remarkParse from "remark-parse";
import remarkRehype from "remark-rehype";
import remarkStringify from "remark-stringify";
import { unified } from "unified";
import { VFile } from "vfile";
import { matter } from "vfile-matter";
import { bench, describe } from "vitest";

import { toHTML } from "../src/html/index.js";
import { Markdown } from "../src/index.js";

import { DOCUMENTS } from "./documents.js";

/** How long each library runs per case; long enough for the 1 MB document to settle. */
const BENCH_TIME_MS = 1_000;

const MARKDOWN_IT = new MarkdownIt({ html: true, linkify: true });

const COMMONMARK_PARSER = new commonmark.Parser();

const COMMONMARK_RENDERER = new commonmark.HtmlRenderer();

const MICROMARK_OPTIONS = {
	extensions: [gfm()],
	htmlExtensions: [gfmHtml()],
	allowDangerousHtml: true,
};

/** remark with GFM alone, the setup most projects start from. */
const REMARK_GFM = unified().use(remarkParse).use(remarkGfm).freeze();

/** remark with GFM, rendered through rehype. */
const REMARK_GFM_HTML = unified()
	.use(remarkParse)
	.use(remarkGfm)
	.use(remarkRehype)
	.use(rehypeStringify)
	.freeze();

/**
 * remark and rehype with the plugins this package's features take: frontmatter read as
 * YAML, directives for tags and annotations, alerts, and raw HTML through a sanitizer.
 */
const UNIFIED_MATCHED_HTML = unified()
	.use(remarkParse)
	.use(remarkFrontmatter)
	.use(remarkGfm)
	.use(remarkDirective)
	.use(remarkAlert)
	.use(remarkRehype, { allowDangerousHtml: true })
	.use(rehypeRaw)
	.use(rehypeSanitize)
	.use(rehypeStringify)
	.freeze();

/** remark reading GFM and frontmatter, and writing Markdown back. */
const REMARK_ROUND_TRIP = unified()
	.use(remarkParse)
	.use(remarkFrontmatter)
	.use(remarkGfm)
	.use(remarkStringify)
	.freeze();

/**
 * A file with its frontmatter read as YAML, which `Markdown.parse` does on every call.
 *
 * @param source - The document's Markdown
 * @returns The file, frontmatter stripped and parsed
 */
function withFrontmatter(source: string): VFile {
	let file = new VFile(source);
	matter(file, { strip: true });
	return file;
}

/**
 * @param source - The document's Markdown
 * @returns The document's tree, which every case past parsing starts from
 */
function parse(source: string): Markdown.Document {
	return unwrap(Markdown.parse(source)).document;
}

for (let { name, source } of DOCUMENTS) {
	let options = { time: BENCH_TIME_MS };

	describe(`${name}: source to tree`, () => {
		bench("@sdxc/markdown", () => void Markdown.parse(source), options);
		bench("unified (remark-gfm)", () => void REMARK_GFM.runSync(REMARK_GFM.parse(source)), options);
		bench("Markdoc", () => void Markdoc.parse(source), options);
		bench("markdown-it", () => void MARKDOWN_IT.parse(source, {}), options);
		bench("marked", () => void Lexer.lex(source, { gfm: true }), options);
		bench("commonmark.js", () => void COMMONMARK_PARSER.parse(source), options);
	});

	describe(`${name}: source to HTML`, () => {
		bench("@sdxc/markdown", () => void toHTML(parse(source)), options);
		bench("unified (remark-gfm + rehype)", () => void REMARK_GFM_HTML.processSync(source), options);
		bench(
			"unified (feature-matched plugins)",
			() => void UNIFIED_MATCHED_HTML.processSync(withFrontmatter(source)),
			options,
		);
		bench(
			"Markdoc",
			() => void Markdoc.renderers.html(Markdoc.transform(Markdoc.parse(source))),
			options,
		);
		bench("markdown-it", () => void MARKDOWN_IT.render(source), options);
		bench("marked", () => void marked.parse(source, { gfm: true, async: false }), options);
		bench("micromark (gfm)", () => void micromark(source, MICROMARK_OPTIONS), options);
		bench(
			"commonmark.js",
			() => void COMMONMARK_RENDERER.render(COMMONMARK_PARSER.parse(source)),
			options,
		);
	});

	describe(`${name}: source back to Markdown`, () => {
		bench("@sdxc/markdown", () => void Markdown.stringify(parse(source)), options);
		bench(
			"unified (remark-stringify)",
			() => void REMARK_ROUND_TRIP.processSync(withFrontmatter(source)),
			options,
		);
		bench("Markdoc", () => void Markdoc.format(Markdoc.parse(source)), options);
	});
}
