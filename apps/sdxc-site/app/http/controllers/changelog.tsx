/**
 * `GET /docs/releases/changelog` — the changelog shell. The release list itself is a lazy
 * frame, so this page can be stored as HTML and the browser loads the notes from KV.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Frame } from "remix/component";
import { createAction } from "remix/router";

import { withBundleCache } from "~/app/http/caching";
import { pageSchema, seo, trailSchema } from "~/app/initializers/seo";
import { buildGuidesNav } from "~/app/services/navigation";
import DocsLayout from "~/resources/layouts/docs";
import DocumentLayout from "~/resources/layouts/document";
import { ChangelogFallback } from "~/resources/views/docs/changelog";
import routes from "~/routes/web";

const TITLE = "Changelog";

const DESCRIPTION = "Every dated release of the collection, newest first, with its notes.";

export default createAction(routes.docs.changelog, async (ctx) => {
	let tree = await buildGuidesNav();
	let activePath = routes.docs.changelog.href();
	let canonical = seo.canonical(ctx.url);

	return await withBundleCache(ctx.request, () =>
		ctx.render(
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
				<DocsLayout tree={tree} activePath={activePath}>
					<Frame
						src="/frames/changelog"
						loading="lazy"
						fallback={<ChangelogFallback description={DESCRIPTION} />}
					/>
				</DocsLayout>
			</DocumentLayout>,
		),
	);
});
