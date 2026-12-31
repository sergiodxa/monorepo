/**
 * `GET /pkg/u/utilities/:utility` — one utility's reference. The quick-reference table is the
 * paired `@example` tags, each live example is a frame drawn from its own module with the
 * code cut from that module's source, and the theme section is the scales the utility
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { AppContext } from "~/app/initializers/router";
import type { Anchor } from "~/app/services/article";
import type { PackageSite } from "~/app/services/package-sites";

import { withBundleCache } from "~/app/http/caching";
import notFound from "~/app/http/controllers/docs-not-found";
import { pageSchema, seo, trailSchema } from "~/app/initializers/seo";
import { adsDayTag } from "~/app/services/ads";
import { CATALOGUE_SOURCE_BASE } from "~/app/services/catalogue-pages";
import { buildPackageSiteNav } from "~/app/services/navigation";
import { pkgHref, pkgMarkdownHref } from "~/app/services/package-sites";
import { findUtility, readUtility } from "~/app/services/utilities";
import { customValue, RESPONSIVE_FAMILY, STATE_FAMILY } from "~/app/services/utility-calls";
import { listUtilityExamples } from "~/app/services/utility-examples";
import { themeScales } from "~/app/services/utility-theme";
import { absoluteUrl } from "~/config/constants";
import { isFeedbackSent } from "~/resources/components/docs-feedback-block";
import DocsLayout from "~/resources/layouts/docs";
import DocumentLayout from "~/resources/layouts/document";
import UtilityView from "~/resources/views/reference/utility";

/**
 * Renders one utility's page inside the `@sdxc/u` site.
 *
 * @param site - The `@sdxc/u` site, whose sidebar the page draws.
 * @param utility - The utility's exported name, as the URL carries it.
 */
export default async function utilityPage(ctx: AppContext, site: PackageSite, utility: string) {
	let tree = await buildPackageSiteNav(site);

	let reference = await readUtility(utility);
	let entry = await findUtility(utility);
	if (reference === null || entry === null) return notFound(ctx, tree);

	let markdownHref = pkgMarkdownHref.item("u", "utilities", utility);

	let table = reference.examples.filter((example) => example.output !== null);
	let snippets = reference.examples.filter((example) => example.output === null);
	let live = await listUtilityExamples(utility);
	let scales = themeScales(reference);
	let custom = customValue(reference);

	let anchors: Anchor[] = [
		table.length > 0 ? { id: "quick-reference", text: "Quick reference", level: 2 } : null,
		live.length > 0 || snippets.length > 0 ? { id: "examples", text: "Examples", level: 2 } : null,
		...live.map((example) => ({ id: `example-${example.slug}`, text: example.title, level: 3 })),
		custom === null ? null : { id: "custom-value", text: "Using a custom value", level: 2 },
		reference.family === STATE_FAMILY
			? null
			: { id: "states", text: "Applying on a state", level: 2 },
		reference.family === RESPONSIVE_FAMILY
			? null
			: { id: "responsive", text: "Responsive design", level: 2 },
		scales.length > 0 ? { id: "theme", text: "Customizing your theme", level: 2 } : null,
		...scales.map((scale) => ({ id: scale.id, text: scale.title, level: 3 })),
	].filter((anchor): anchor is Anchor => anchor !== null);

	let activePath = pkgHref.item("u", "utilities", utility);
	let canonical = seo.canonical(ctx.url);

	return await withBundleCache(
		ctx.request,
		async () => {
			let response = ctx.render(
				<DocumentLayout
					assets={ctx.assets}
					title={`${reference.property} — @sdxc/u`}
					description={reference.summary}
					canonical={ctx.url.href}
					schema={[
						pageSchema({
							name: reference.property,
							description: reference.summary,
							url: canonical,
							cardTitle: `${reference.property} — @sdxc/u`,
						}),
						trailSchema(
							[
								{ name: "Packages", url: pkgHref.index() },
								{ name: "@sdxc/u", url: pkgHref.site("u") },
							],
							{ name: reference.property, url: canonical },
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
						<UtilityView
							reference={reference}
							examples={live}
							href={activePath}
							markdownHref={markdownHref}
							markdownUrl={absoluteUrl(markdownHref)}
							sourceUrl={`${CATALOGUE_SOURCE_BASE}u/src/${entry.family}/${entry.module}.ts`}
						/>
					</DocsLayout>
				</DocumentLayout>,
			);

			return response;
		},
		adsDayTag(),
	);
}
