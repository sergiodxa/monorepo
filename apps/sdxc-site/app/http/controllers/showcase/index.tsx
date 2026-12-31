/**
 * `GET /showcase` — everything built on these packages: the applications and product landings
 * running in production in a row of large tiles, then every demo for an invented product in one grid.
 * `?kind=` narrows the page, so each filter is a link with its own address.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { createAction } from "remix/router";

import type { ShowcaseFilter } from "~/app/services/case-studies";

import { withBundleCache } from "~/app/http/caching";
import { pageSchema, seo } from "~/app/initializers/seo";
import {
	SHOWCASE_FILTERS,
	listShowcaseItems,
	matchesFilter,
	readFilter,
	readUsage,
} from "~/app/services/case-studies";
import { listShowcase } from "~/app/services/showcase";
import SiteHeader from "~/resources/components/site-header";
import DocumentLayout from "~/resources/layouts/document";
import ShowcaseView from "~/resources/views/showcase/index";
import routes from "~/routes/web";

/** What a reader learns from the page before they scroll, for search results and link previews. */
const DESCRIPTION =
	"Applications running in production on the sdxc packages, and demos for invented products built from @sdxc/ui — each with a case study of what it demonstrates and what it is built from.";

export default createAction(routes.showcase.index, async (ctx) => {
	let filter = readFilter(ctx.url.searchParams.get("kind"));
	let items = await listShowcaseItems();
	let counts = Object.fromEntries(
		SHOWCASE_FILTERS.map((name) => [
			name,
			items.filter((item) => matchesFilter(item, name)).length,
		]),
	) as Record<ShowcaseFilter, number>;

	let packageCounts = new Map(listShowcase().map((entry) => [entry.directory, entry.packageCount]));
	for (let item of items) {
		if (item.kind === "production" && !packageCounts.has(item.slug)) {
			packageCounts.set(item.slug, (await readUsage(item.slug)).packages.length);
		}
	}
	let production = items
		.filter((item) => item.kind === "production")
		.sort(
			(a, b) =>
				Number(a.category !== "app") - Number(b.category !== "app") ||
				Number(b.liveHref !== null) - Number(a.liveHref !== null) ||
				(packageCounts.get(b.slug) ?? 0) - (packageCounts.get(a.slug) ?? 0),
		);
	let demos = items.filter((item) => item.kind === "demo" && matchesFilter(item, filter));

	return await withBundleCache(
		ctx.request,
		async () => {
			let response = ctx.render(
				<DocumentLayout
					assets={ctx.assets}
					title="Showcase — sdxc"
					description={DESCRIPTION}
					canonical={new URL(routes.showcase.index.href(), ctx.url).href}
					schema={pageSchema({
						name: "Showcase",
						description: DESCRIPTION,
						url: seo.canonical(ctx.url),
						cardTitle: "Showcase — sdxc",
					})}
				>
					<SiteHeader activePath={routes.showcase.index.href()} />

					<ShowcaseView
						filter={filter}
						counts={counts}
						production={production}
						packageCounts={packageCounts}
						demos={demos}
					/>
				</DocumentLayout>,
			);

			return response;
		},
		ctx.url.search,
	);
});
