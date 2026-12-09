/**
 * The example a package's hero sets beside its pitch, hand-picked in
 * `resources/hero-examples/<name>.md` as one fenced block in the guides' Markdown vocabulary,
 * so its title tag names a file and it highlights as the guides do.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { currentLog } from "@sdxc/logger";
import { Markdown } from "@sdxc/markdown";
import { toRemix } from "@sdxc/markdown/remix";
import { isFailure } from "@sdxc/result";

import { prepareArticle } from "~/app/services/article";
import { MARKDOWN_OPTIONS } from "~/app/services/content";
import { DOCS_COMPONENTS } from "~/resources/components/markdown-components";

/** Where the picks live, one file per package directory. */
const EXAMPLES_PREFIX = "../../resources/hero-examples/";

const exampleLoaders = import.meta.glob<string>("../../resources/hero-examples/*.md", {
	query: "?raw",
	import: "default",
});

/** The package directories that have a hand-picked example. */
export function listHeroExamples(): string[] {
	return Object.keys(exampleLoaders).map((path) =>
		path.slice(EXAMPLES_PREFIX.length).replace(/\.md$/, ""),
	);
}

/**
 * A pick parsed and prepared, or `null` for a package without one. A pick that will not parse
 * is logged with the line it stopped at and leaves the hero to its README fallback.
 */
export async function readHeroExampleDocument(name: string): Promise<Markdown.Document | null> {
	let load = exampleLoaders[`${EXAMPLES_PREFIX}${name}.md`];
	if (!load) return null;

	let parsed = Markdown.parse(await load(), MARKDOWN_OPTIONS);
	if (isFailure(parsed)) {
		currentLog()?.fail(parsed.error, {
			package: name,
			line: parsed.error.position?.start.line ?? null,
		});
		return null;
	}

	let prepared = prepareArticle(parsed.data.document, MARKDOWN_OPTIONS);
	if (isFailure(prepared)) {
		currentLog()?.fail(prepared.error, {
			package: name,
			line: prepared.error.position?.start.line ?? null,
		});
		return null;
	}

	return prepared.data;
}

/** The pick rendered for the hero, or `null` for a package without one. */
export async function readHeroExample(name: string): Promise<ReturnType<typeof toRemix> | null> {
	let document = await readHeroExampleDocument(name);
	return document === null ? null : toRemix(document, { components: DOCS_COMPONENTS });
}
