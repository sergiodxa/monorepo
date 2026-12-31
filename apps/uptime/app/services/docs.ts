/**
 * Documentation module for the public `/docs` site. Loads the bundled Markdown files
 * under `resources/docs/**` via `import.meta.glob`, validates their frontmatter with
 * `remix/data-schema`, and groups entries into ordered sections for the sidebar and hub.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Markdown } from "@sdxc/markdown";
import { isSuccess } from "@sdxc/result";

import type { DocEntry, DocSection } from "~/app/services/docs-format";

import { MARKDOWN_OPTIONS } from "~/app/services/docs-format";

const docFileLoaders = import.meta.glob<string>("../../resources/docs/**/*.md", {
	query: "?raw",
	import: "default",
});

/** What a reader does with a page, which search labels each result with. */
export type DocKind = "guide" | "troubleshooting" | "concept" | "reference";

/** Lists every doc, grouped into sections ordered by `frontmatter.section.order`. */
export async function listDocs(): Promise<DocSection[]> {
	let docs: DocEntry[] = [];

	for (let [filePath, loadContent] of Object.entries(docFileLoaders)) {
		let content = await loadContent();
		let result = Markdown.frontmatter(content, MARKDOWN_OPTIONS);
		if (!isSuccess(result)) continue;

		docs.push({ path: docPath(filePath), frontmatter: result.data.frontmatter });
	}

	let sections = new Map<string, DocSection>();
	for (let doc of docs) {
		let sectionTitle = doc.frontmatter.section.title;
		let section = sections.get(sectionTitle);
		if (!section) {
			section = { title: sectionTitle, order: doc.frontmatter.section.order, docs: [] };
			sections.set(sectionTitle, section);
		}
		section.docs.push(doc);
	}

	for (let section of sections.values()) {
		section.docs.sort((a, b) => a.frontmatter.order - b.frontmatter.order);
	}

	return Array.from(sections.values()).sort((a, b) => a.order - b.order);
}

/** Every doc's raw source beside its path, for the search index. */
export async function loadDocSources(): Promise<Array<{ path: string; source: string }>> {
	return Promise.all(
		Object.entries(docFileLoaders).map(async ([filePath, loadContent]) => ({
			path: docPath(filePath),
			source: await loadContent(),
		})),
	);
}

/** The URL a bundled doc file is served at. */
function docPath(filePath: string): string {
	return filePath.replace("../../resources/docs/", "/docs/").replace(/\.md$/, "");
}

/** Resolves the raw-content loader for one doc slug (e.g. `concepts/monitors`). */
export function getDocLoader(slug: string) {
	let path = `../../resources/docs/${slug}.md`;
	let loader = docFileLoaders[path];
	if (!loader) return null;
	return { loader, path };
}

/**
 * The kind of page a path holds, read from the folder it lives in, so a new doc is
 * labelled by where it is filed.
 */
export function docKind(path: string): DocKind {
	if (path.startsWith("/docs/troubleshooting/")) return "troubleshooting";
	if (path.startsWith("/docs/concepts/")) return "concept";
	if (path.startsWith("/docs/api/")) return "reference";
	return "guide";
}

/** Finds one doc by its path across every section, or `null` for a path no doc serves. */
export function findDoc(sections: DocSection[], path: string): DocEntry | null {
	for (let section of sections) {
		let doc = section.docs.find((entry) => entry.path === path);
		if (doc) return doc;
	}
	return null;
}
