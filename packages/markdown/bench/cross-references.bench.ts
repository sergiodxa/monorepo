/**
 * What recognizing cross-references costs: a parse with GitHub, GitLab and Linear syntaxes
 * against one without, the full source-to-HTML path with references linked, and the same
 * GitHub linking through unified with `remark-github`.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import { unwrap } from "@sdxc/result";
import rehypeStringify from "rehype-stringify";
import remarkGfm from "remark-gfm";
import remarkGithub from "remark-github";
import remarkParse from "remark-parse";
import remarkRehype from "remark-rehype";
import { unified } from "unified";
import { bench, describe } from "vitest";

import { toHTML } from "../src/html/index.js";
import { Markdown } from "../src/index.js";
import { crossReferences, github, gitlab, linear } from "../src/plugin/cross-references.js";

import { REFERENCE_DOCUMENTS } from "./documents.js";

/** The three presets a GitLab project tracked in Linear would register. */
const ALL_SYNTAX = [
	gitlab({ project: "acme/app" }),
	github({ repository: "acme/app" }),
	linear({ teams: ["ENG"], workspace: "acme" }),
] as const;

/** GitHub alone, matching what `remark-github` recognizes. */
const GITHUB_SYNTAX = [github({ repository: "acme/app" })] as const;

/** unified's GitHub pipeline: GFM, references linked, then HTML. */
const UNIFIED_GITHUB = unified()
	.use(remarkParse)
	.use(remarkGfm)
	.use(remarkGithub, { repository: "acme/app" })
	.use(remarkRehype)
	.use(rehypeStringify)
	.freeze();

for (let { name, source } of REFERENCE_DOCUMENTS) {
	describe(`${name}: parse`, () => {
		bench("without syntaxes", () => void Markdown.parse(source));
		bench("with GitHub, GitLab and Linear", () => {
			void Markdown.parse(source, { crossReferences: ALL_SYNTAX });
		});
	});

	describe(`${name}: source to HTML with references linked`, () => {
		bench("@sdxc/markdown, no references", () => {
			void toHTML(unwrap(Markdown.parse(source)).document);
		});
		bench("@sdxc/markdown, GitHub, GitLab and Linear", () => {
			let { document } = unwrap(Markdown.parse(source, { crossReferences: ALL_SYNTAX }));
			void toHTML(unwrap(Markdown.walk(document, crossReferences(ALL_SYNTAX))));
		});
	});

	describe(`${name}: GitHub references to HTML`, () => {
		bench("@sdxc/markdown (github preset)", () => {
			let { document } = unwrap(Markdown.parse(source, { crossReferences: GITHUB_SYNTAX }));
			void toHTML(unwrap(Markdown.walk(document, crossReferences(GITHUB_SYNTAX))));
		});
		bench("unified (remark-github)", () => void UNIFIED_GITHUB.processSync(source).toString());
	});
}
