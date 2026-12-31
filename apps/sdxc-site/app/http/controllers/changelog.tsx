/**
 * `GET /docs/releases/changelog` — one entry per dated release, newest first, with the
 * notes it went out with.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { createAction } from "remix/router";

import type { Anchor } from "~/app/services/article";

import { withBundleCache } from "~/app/http/caching";
import { siteCache } from "~/app/initializers/cache";
import { pageSchema, seo, trailSchema } from "~/app/initializers/seo";
import { readChangelog, parseNotes } from "~/app/services/changelog";
import { buildGuidesNav } from "~/app/services/navigation";
import { isFeedbackSent } from "~/resources/components/docs-feedback-block";
import DocsLayout from "~/resources/layouts/docs";
import DocumentLayout from "~/resources/layouts/document";
import ChangelogView from "~/resources/views/docs/changelog";
import routes from "~/routes/web";

const TITLE = "Changelog";

const DESCRIPTION = "Every dated release of the collection, newest first, with its notes.";

export default createAction(routes.docs.changelog, async (ctx) => {
	let tree = await buildGuidesNav();
	let cache = siteCache();
	let releases = await readChangelog(cache);

	/** The rail lists the dates alone: a release's own headings belong to its notes. */
	let anchors: Anchor[] = releases.map((release) => ({
		id: release.version,
		text: release.version,
		level: 2,
	}));

	let activePath = routes.docs.changelog.href();
	let canonical = seo.canonical(ctx.url);

	return await withBundleCache(
		ctx.request,
		() => {
			let response = ctx.render(
				<DocumentLayout
					assets={ctx.assets}
					title={`${TITLE} — sdxc`}
					description={DESCRIPTION}
					canonical={ctx.url.href}
					schema={[
						pageSchema({
							name: TITLE,
							description: DESCRIPTION,
							url: canonical,
							cardTitle: `${TITLE} — sdxc`,
						}),
						trailSchema([{ name: "Documentation", url: routes.docs.index.href() }], {
							name: TITLE,
							url: canonical,
						}),
					]}
					siteFooter={false}
				>
					<DocsLayout
						tree={tree}
						filterQuery={ctx.url.searchParams.get("filter")}
						activePath={activePath}
						anchors={anchors}
						feedback={{ sent: isFeedbackSent(ctx.url) }}
					>
						<ChangelogView
							description={DESCRIPTION}
							releases={releases.map((release) => ({ release, notes: parseNotes(release.notes) }))}
						/>
					</DocsLayout>
				</DocumentLayout>,
			);

			return response;
		},
		releases.map((release) => release.version).join(","),
	);
});
