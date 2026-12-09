/**
 * `GET /pkg` — every published package, under the same taxonomy the landing page
 * groups them by. Sixty names are unscannable as an alphabet, so the page is
 * grouped for a reader browsing and filterable for one who already knows what they
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { SearchIcon } from "@sdxc/icons";
import { mf } from "@sdxc/microformats/ui";
import { fg } from "@sdxc/u/color";
import { vstack } from "@sdxc/u/layout";
import { m } from "@sdxc/u/size";
import { font, text, textTransform, tracking } from "@sdxc/u/typography";
import { Button, Keyboard } from "@sdxc/ui";
import { DocsPageHeader } from "@sdxc/ui/docs";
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
import RuledGrid, { RuledCell } from "~/resources/components/ruled-grid";
import { SEARCH_DIALOG_ID } from "~/resources/components/search-trigger";
import DocsLayout from "~/resources/layouts/docs";
import DocumentLayout from "~/resources/layouts/document";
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
					<article mix={[mf("h-feed")]}>
						<DocsPageHeader>
							<DocsPageHeader.Title>
								<span mix={[mf("p-name")]}>Every package</span>
							</DocsPageHeader.Title>
							<DocsPageHeader.Description>
								<span mix={[mf("p-summary")]}>{DESCRIPTION}</span>
							</DocsPageHeader.Description>
						</DocsPageHeader>

						<div mix={[m("2rem", 0, 0, 0)]}>
							<Button
								type="button"
								color="neutral"
								variant="outline"
								commandfor={SEARCH_DIALOG_ID}
								command="show-modal"
							>
								<SearchIcon size={16} aria-hidden="true" />
								Search the packages
								<Keyboard mix={[fg("inherit")]}>⌘K</Keyboard>
							</Button>
						</div>

						<div mix={[vstack({ gap: 10, align: "stretch" }), m("3rem", 0, 0, 0)]}>
							{groups.map((group) => (
								<section key={group.title} mix={[vstack({ gap: 4, align: "stretch" })]}>
									<h2
										mix={[
											m(0),
											font("mono"),
											text("xs"),
											textTransform("uppercase"),
											tracking("widest"),
											fg("neutral"),
										]}
									>
										{group.title}
									</h2>

									<RuledGrid min="16rem">
										{group.packages.map((entry) => (
											<RuledCell
												key={entry.name}
												href={pkgHref.site(entry.directory)}
												name={entry.name}
												description={entry.description}
												entry
											/>
										))}
									</RuledGrid>
								</section>
							))}
						</div>
					</article>
				</DocsLayout>
			</DocumentLayout>,
		);

		return response;
	});
}
