/**
 * A package's README as its site renders it: parsed, prepared and split into the overview its
 * entry page draws and the API section its API page draws. A README that will not parse leaves
 * both pages their manifest frame, and the failure is logged with the line it stopped at.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { currentLog } from "@sdxc/logger";
import { Markdown } from "@sdxc/markdown";
import { toRemix } from "@sdxc/markdown/remix";
import { isFailure } from "@sdxc/result";

import type { Anchor } from "~/app/services/article";
import type { PackageEntry } from "~/app/services/packages";

import { preparePackageReadme, tableOfContents } from "~/app/services/article";
import { readPackageReadme } from "~/app/services/packages";
import { DOCS_COMPONENTS } from "~/resources/components/markdown-components";

/** One part of a README, rendered, with the headings its rail lists. */
export interface RenderedPart {
	content: ReturnType<typeof toRemix>;
	anchors: Anchor[];
}

/** Both parts of a README; `api` is `null` for a README without an `## API` section. */
export interface RenderedReadme {
	overview: RenderedPart;
	api: RenderedPart | null;
	/** The package in use when it has no hand-picked example: `firstExample`, rendered alone. */
	example: ReturnType<typeof toRemix> | null;
}

/** The languages a source example is written in, preferred over any shell block. */
const SOURCE_LANGUAGES = new Set(["ts", "tsx", "typescript", "js", "jsx", "javascript"]);

/** The languages a command-line package shows its use in. */
const SHELL_LANGUAGES = new Set(["sh", "bash", "shell", "console"]);

/** The longest example the hero shows whole, so it fits beside the pitch on one screen. */
export const EXAMPLE_MAX_LINES = 24;

/**
 * The package's README prepared for its site, or `null` when the file is missing or will not
 * parse.
 */
export async function readRenderedReadme(entry: PackageEntry): Promise<RenderedReadme | null> {
	let source = await readPackageReadme(entry.directory);
	if (source === null) return null;

	let parsed = Markdown.parse(source);
	if (isFailure(parsed)) {
		currentLog()?.fail(parsed.error, {
			package: entry.name,
			line: parsed.error.position?.start.line ?? null,
		});
		return null;
	}

	let prepared = preparePackageReadme(parsed.data.document, entry.directory);
	if (isFailure(prepared)) {
		currentLog()?.fail(prepared.error, {
			package: entry.name,
			line: prepared.error.position?.start.line ?? null,
		});
		return null;
	}

	let render = (document: Markdown.Document): RenderedPart => ({
		content: toRemix(document, { components: DOCS_COMPONENTS }),
		anchors: tableOfContents(document),
	});
	let { api, overview } = prepared.data;
	let example = firstExample(overview);
	return {
		overview: render(overview),
		api: api === null ? null : render(api),
		example:
			example === null
				? null
				: toRemix({ ...overview, children: [example] }, { components: DOCS_COMPONENTS }),
	};
}

/**
 * The overview's first top-level source block that fits the hero whole, else its first shell
 * block of more than one line, since a one-line block is the install the hero already shows.
 * It is read after highlighting so it renders as the page's own code blocks do.
 */
export function firstExample(document: Markdown.Document): Markdown.Code | null {
	let fitting = document.children.filter(
		(node): node is Markdown.Code => node.type === "code" && lineCount(node) <= EXAMPLE_MAX_LINES,
	);
	return (
		fitting.find((node) => SOURCE_LANGUAGES.has(node.language ?? "")) ??
		fitting.find((node) => SHELL_LANGUAGES.has(node.language ?? "") && lineCount(node) > 1) ??
		null
	);
}

/** How many lines a block draws, its trailing newline aside. */
export function lineCount(node: Markdown.Code): number {
	return node.content.trimEnd().split("\n").length;
}
