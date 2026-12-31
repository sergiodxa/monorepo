/**
 * `GET /pkg` — every published package, under the same taxonomy the landing page
 * groups them by. Sixty names are unscannable as an alphabet, so the page is
 * grouped for a reader browsing and filterable for one who already knows what they
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import * as s from "remix/data-schema";
import { createAction } from "remix/router";

import type { AppContext } from "~/app/initializers/router";

import { withBundleCache } from "~/app/http/caching";
import { represent } from "~/app/http/representation";
import { pageSchema, seo } from "~/app/initializers/seo";
import { buildPackagesNav } from "~/app/services/navigation";
import { packagesMarkdown } from "~/app/services/package-site-markdown";
import { pkgHref } from "~/app/services/package-sites";
import { listPackageGroups } from "~/app/services/packages";
import DocsLayout from "~/resources/layouts/docs";
import DocumentLayout from "~/resources/layouts/document";
import PackagesView from "~/resources/views/package/index";
import routes from "~/routes/web";

const DESCRIPTION =
	"Every published package, grouped by the problem it solves and filterable by name or description.";

/** Renders the index, or its Markdown for a request that prefers it. */
export default createAction(routes.pkg.index, async (ctx) =>
	represent(ctx.request, s.parse(s.object({ format: s.optional(s.string()) }), ctx.params).format, {
		html: () => renderIndex(ctx),
		markdown: async () => packagesMarkdown(),
	}),
);

/** The index as a page: every package under its group, each linking to its own site. */
async function renderIndex(ctx: AppContext) {
	let tree = await buildPackagesNav();
	let groups = listPackageGroups();

	return await withBundleCache(ctx.request, async () => {
		let response = ctx.render(
			<DocumentLayout
				assets={ctx.assets}
				title="Packages — sdxc"
				description={DESCRIPTION}
				canonical={ctx.url.href}
				schema={pageSchema({
					name: "Every package",
					description: DESCRIPTION,
					url: seo.canonical(ctx.url),
					cardTitle: "Packages — sdxc",
				})}
				siteFooter={false}
			>
				<DocsLayout
					tree={tree}
					filterQuery={ctx.url.searchParams.get("filter")}
					activePath={pkgHref.index()}
				>
					<PackagesView description={DESCRIPTION} groups={groups} />
				</DocsLayout>
			</DocumentLayout>,
		);

		return response;
	});
}
