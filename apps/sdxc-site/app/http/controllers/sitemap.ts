/**
 * `GET /sitemap.xml` — every page a crawler should know about, listed by
 * `@sdxc/sitemap`. The list is derived from the guides, the manifests and each package
 * site's kinds, so a package published, a guide written or a utility, component or mixin
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { xml } from "@sdxc/http/response";
import { fromRoutes } from "@sdxc/sitemap/remix";
import { createAction } from "remix/router";

import type { GuideEntry } from "~/app/services/docs";

import { withBundleCache } from "~/app/http/caching";
import { listCaseStudySlugs } from "~/app/services/case-studies";
import { listCataloguePages } from "~/app/services/catalogue-pages";
import { listEveryGuide } from "~/app/services/docs";
import { findPackageSite } from "~/app/services/package-sites";
import { listCurrentPackages } from "~/app/services/packages";
import { SITE_URL } from "~/config/constants";
import routes from "~/routes/web";

/** How a landing page ranks against a reference page, which is what `priority` orders. */
const PRIORITY = {
	home: 1,
	hub: 0.9,
	guide: 0.8,
	packageIndex: 0.9,
	package: 0.7,
	reference: 0.6,
} as const;

export default createAction(routes.sitemap, async (ctx) => {
	return await withBundleCache(ctx.request, async () => {
		let [guides, catalogue] = await Promise.all([listEveryGuide(), listCataloguePages()]);
		let sites = listCurrentPackages().flatMap((entry) => {
			let site = findPackageSite(entry.directory);
			return site === null ? [] : [site];
		});
		let caseStudies = listCaseStudySlugs();

		let reference = { priority: PRIORITY.reference, frequency: "weekly" as const };

		let sitemap = fromRoutes(routes, SITE_URL, {
			home: { priority: PRIORITY.home, frequency: "weekly" },
			philosophy: false,
			showcase: {
				index: { priority: PRIORITY.hub, frequency: "weekly" },
				show: caseStudies.map((slug) => ({
					params: { slug },
					priority: PRIORITY.guide,
					frequency: "monthly" as const,
				})),
				demo: false,
				demoFrame: false,
				demoStream: false,
				demoFile: false,
				media: false,
			},
			security: false,
			maintenance: false,
			sponsors: false,
			docs: {
				index: { priority: PRIORITY.hub, frequency: "weekly" },
				changelog: false,
				contact: false,
				show: guides.flatMap((guide) => (guide.site === null ? [guideEntry(guide)] : [])),
			},
			pkg: {
				index: { priority: PRIORITY.packageIndex, frequency: "weekly" },
				show: sites.map((site) => ({
					params: { name: site.name },
					priority: PRIORITY.package,
					frequency: "weekly" as const,
				})),
				api: sites.map((site) => ({ params: { name: site.name }, ...reference })),
				list: sites.flatMap((site) =>
					site.kinds.map((kind) => ({
						params: { name: site.name, kind },
						priority: PRIORITY.package,
						frequency: "weekly" as const,
					})),
				),
				item: [
					...guides.flatMap((guide) =>
						guide.site === null
							? []
							: [
									{
										...guideEntry(guide),
										params: { name: guide.site, kind: "guides", slug: guide.slug },
									},
								],
					),
					...catalogue.map((page) => {
						let [name = "", kind = "", ...slug] = page.href.slice("/pkg/".length).split("/");
						return { params: { name, kind, slug: slug.join("/") }, ...reference };
					}),
				],
			},
			legacyApi: false,
			frames: false,
			examples: false,
			llms: false,
			sitemap: false,
			feed: false,
			searchIndex: false,
			mcp: false,
			search: false,
			searchFrame: false,
			health: false,
			schemas: {
				index: { priority: PRIORITY.reference, frequency: "monthly" },
				health: false,
				pixelArt: false,
				kitConfig: false,
				kitLock: false,
			},
			robots: false,
			stats: false,
			legacyDemos: false,
		});

		return xml(sitemap.toString());
	});
});

/** A guide's sitemap entry, dated by its `lastUpdated`. */
function guideEntry(guide: GuideEntry) {
	let updated = guide.frontmatter.lastUpdated;
	return {
		params: { slug: guide.slug },
		priority: PRIORITY.guide,
		frequency: "monthly" as const,
		...(updated ? { updatedAt: new Date(updated) } : {}),
	};
}
