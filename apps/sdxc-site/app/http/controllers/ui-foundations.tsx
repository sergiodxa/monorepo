/**
 * `GET /pkg/ui/guides/<namespace>-foundations` — the guide each `@sdxc/ui` namespace opens
 * with: what the namespace solves and when to reach for it, the ideas its components
 * share, and every CSS variable it reads or declares.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { AppContext } from "~/app/initializers/router";
import type { Anchor } from "~/app/services/article";
import type { NavTree } from "~/app/services/navigation";
import type { Foundations } from "~/resources/content/foundations";

import { withBundleCache } from "~/app/http/caching";
import { pageSchema, seo, trailSchema } from "~/app/initializers/seo";
import { adsDayTag } from "~/app/services/ads";
import { CATALOGUE_SOURCE_BASE } from "~/app/services/catalogue-pages";
import { pkgHref, pkgMarkdownHref } from "~/app/services/package-sites";
import { THEMING_SLUG } from "~/app/services/theming";
import { absoluteUrl } from "~/config/constants";
import { isFeedbackSent } from "~/resources/components/docs-feedback-block";
import DocsLayout from "~/resources/layouts/docs";
import DocumentLayout from "~/resources/layouts/document";
import FoundationsView, { variablesAnchor } from "~/resources/views/reference/foundations";

/**
 * Renders one namespace's Foundations page.
 *
 * @param ctx - The request being answered.
 * @param tree - The `@sdxc/ui` site's tree, so the shell around the page still navigates.
 * @param foundations - The namespace the page introduces.
 * @returns The rendered page, with the cache policy every generated page carries.
 */
export default async function foundationsPage(
	ctx: AppContext,
	tree: NavTree,
	foundations: Foundations,
) {
	let markdownHref = pkgMarkdownHref.item("ui", "guides", foundations.slug);
	let activePath = pkgHref.item("ui", "guides", foundations.slug);

	let anchors: Anchor[] = [
		{ id: "when", text: "When to reach for it", level: 2 },
		{ id: "ideas", text: "Shared ideas", level: 2 },
		{ id: "variables", text: "CSS variables", level: 2 },
		...foundations.variables.map((group) => ({
			id: variablesAnchor(group.title),
			text: group.title,
			level: 3,
		})),
	];

	let canonical = seo.canonical(ctx.url);

	return await withBundleCache(
		ctx.request,
		async () => {
			let response = ctx.render(
				<DocumentLayout
					assets={ctx.assets}
					title={`${foundations.title} — @sdxc/ui`}
					description={foundations.summary}
					canonical={ctx.url.href}
					schema={[
						pageSchema({
							name: foundations.title,
							description: foundations.summary,
							url: canonical,
							cardTitle: `${foundations.title} — @sdxc/ui`,
						}),
						trailSchema(
							[
								{ name: "Packages", url: pkgHref.index() },
								{ name: "@sdxc/ui", url: pkgHref.site("ui") },
							],
							{ name: foundations.title, url: canonical },
						),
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
						<FoundationsView
							foundations={foundations}
							href={activePath}
							themingHref={pkgHref.item("ui", "guides", THEMING_SLUG)}
							markdownHref={markdownHref}
							markdownUrl={absoluteUrl(markdownHref)}
							sourceUrl={`${CATALOGUE_SOURCE_BASE}${foundations.source}`}
						/>
					</DocsLayout>
				</DocumentLayout>,
			);

			return response;
		},
		adsDayTag(),
	);
}
