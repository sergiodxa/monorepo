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
}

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
	return { overview: render(overview), api: api === null ? null : render(api) };
}
