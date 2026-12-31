/**
 * What a documentation file may hold and how the docs are listed: the frontmatter and tags every
 * file under `resources/docs/` is held to, and the sections the sidebar, the pager and the hub
 * read. It loads no file, so anything that draws a docs page can import it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { DocsTree } from "@sdxc/ui/docs";

import { Markdown } from "@sdxc/markdown";
import * as s from "remix/data-schema";

const frontmatterSchema = s.object({
	title: s.string(),
	description: s.string(),
	section: s.object({
		title: s.string(),
		order: s.number(),
	}),
	order: s.number(),
	lastUpdated: s.optional(s.string()),
	/** One fixed sentence under the title naming who or what a page's task needs. */
	notice: s.optional(s.string()),
	/** Doc paths the page hands the reader on to, in the order a reader takes them. */
	next: s.optional(s.array(s.string())),
	/** Words a reader may search with that the page never uses ("check" for a monitor). */
	keywords: s.optional(s.array(s.string())),
});

export type DocFrontmatter = s.InferOutput<typeof frontmatterSchema>;

/**
 * The tags a doc may write beyond Markdown: a numbered procedure, the product's own
 * controls as chips, keys, an inline product mockup, a list of questions, and the API
 * reference's operation placeholder. Each `step` carries its own `id` for the rail.
 */
const DOC_TAGS = {
	steps: {},
	step: { attributes: s.object({ id: s.string(), title: s.string() }) },
	ui: { content: "inline" },
	uipath: { content: "none", attributes: s.object({ items: s.array(s.string()) }) },
	kbd: { content: "inline" },
	mockup: {
		content: "none",
		attributes: s.object({ area: s.string(), caption: s.optional(s.string()) }),
	},
	faq: {},
	question: { attributes: s.object({ title: s.string() }) },
	operation: { content: "none", attributes: s.object({ name: s.string() }) },
} satisfies Markdown.Options["tags"];

/**
 * Hoisted so the index's frontmatter-only reads, the page's full parse and the search
 * index agree on the schema and the tags every doc file is held to.
 */
export const MARKDOWN_OPTIONS = {
	frontmatter: frontmatterSchema,
	tags: DOC_TAGS,
} satisfies Markdown.Options;

/** One doc as the sidebar, hub and search list it. */
export interface DocEntry {
	path: string;
	frontmatter: DocFrontmatter;
}

export interface DocSection {
	title: string;
	order: number;
	docs: DocEntry[];
}

/** The sections as the shared sidebar and pager read them, in sidebar order. */
export function toDocsTree(sections: DocSection[], label: string): DocsTree {
	return {
		label,
		sections: sections.map((section) => ({
			title: section.title,
			items: section.docs.map((doc) => ({ title: doc.frontmatter.title, href: doc.path })),
		})),
	};
}
