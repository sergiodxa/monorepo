/**
 * `GET /docs` — the hub. A reader arriving here wants one of a small number of
 * different things, and a sidebar with three hundred leaves answers none of them, so
 * the page routes by intent: a path to start on, search, and every section with its size.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isApplePlatform } from "@sdxc/user-agent/helpers";
import { createAction } from "remix/router";

import type { HubCard } from "~/resources/components/hub-cards";

import { withBundleCache } from "~/app/http/caching";
import { pageSchema, seo } from "~/app/initializers/seo";
import { describeSection, listGuides, sectionGuides } from "~/app/services/docs";
import { buildGuidesNav } from "~/app/services/navigation";
import { pkgHref } from "~/app/services/package-sites";
import { readPackageFacts } from "~/app/services/packages";
import DocsLayout from "~/resources/layouts/docs";
import DocumentLayout from "~/resources/layouts/document";
import DocsHubView from "~/resources/views/docs/hub";
import routes from "~/routes/web";

const DESCRIPTION =
	"What the collection is, the conventions it keeps, and how to build a Remix app with it, from the router to the jobs behind it.";

/** A section's count, worded for a reader scanning the cards. */
function formatGuideCount(count: number): string {
	return count === 1 ? "1 guide" : `${count} guides`;
}

/**
 * Renders the hub: the first section's guides as the larger "Start here" cards, then every
 * other section entered at its first guide with its guide count, then the package index and
 * the changelog as sections of their own.
 */
export default createAction(routes.docs.index, async (ctx) => {
	let [first, ...rest] = await listGuides(null);
	let tree = await buildGuidesNav();
	let facts = readPackageFacts();

	let start: HubCard[] = (first?.guides ?? []).map((guide) => ({
		title: guide.frontmatter.title,
		href: routes.docs.show.href({ slug: guide.slug }),
		description: guide.frontmatter.description,
		eyebrow: first?.title,
	}));

	let sections = rest
		.flatMap((section): HubCard[] => {
			let guides = sectionGuides(section);
			let entry = guides.at(0);
			if (!entry) return [];
			return [
				{
					title: section.title,
					href: routes.docs.show.href({ slug: entry.slug }),
					description: describeSection(section),
					count: formatGuideCount(guides.length),
				},
			];
		})
		.concat([
			{
				title: "Package reference",
				href: pkgHref.index(),
				description:
					"Every package, grouped by the problem it solves, each with a site of its own.",
				count: `${facts.published} packages`,
			},
			{
				title: "Changelog",
				href: routes.docs.changelog.href(),
				description: "What each day's release shipped, with the commits that went into it.",
			},
		]);

	return await withBundleCache(ctx.request, async () => {
		let response = ctx.render(
			<DocumentLayout
				assets={ctx.assets}
				title="Documentation — sdxc"
				description={DESCRIPTION}
				canonical={ctx.url.href}
				schema={pageSchema({
					name: "Documentation",
					description: DESCRIPTION,
					url: seo.canonical(ctx.url),
					cardTitle: "Documentation — sdxc",
				})}
				siteFooter={false}
			>
				<DocsLayout
					tree={tree}
					filterQuery={ctx.url.searchParams.get("filter")}
					activePath={routes.docs.index.href()}
				>
					<DocsHubView
						description={DESCRIPTION}
						appleKeyboard={isApplePlatform(ctx)}
						start={start}
						sections={sections}
					/>
				</DocsLayout>
			</DocumentLayout>,
		);

		return response;
	});
});
