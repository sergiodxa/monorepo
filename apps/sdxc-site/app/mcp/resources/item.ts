/**
 * Serves every page of every package's site as a resource: the guides written for a package,
 * then each `@sdxc/u` utility and each `@sdxc/ui` guide, component and export, in the order
 * their sidebars list them.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { createResource } from "@sdxc/mcp/server";

import resourceset from "~/app/mcp/resources";
import { listCataloguePages } from "~/app/services/catalogue-pages";
import { listGuides, listGuideSites, sectionGuides } from "~/app/services/docs";
import { itemMarkdown } from "~/app/services/package-site-markdown";
import { findPackageSite, siteKind } from "~/app/services/package-sites";
import { absoluteUrl } from "~/config/constants";

/** Lists every package site's guides and catalogue pages; reads one by its site, kind and slug. */
export default createResource(resourceset.item, {
	list: async () => {
		let items = [];

		for (let site of listGuideSites()) {
			for (let section of await listGuides(site)) {
				for (let guide of sectionGuides(section)) {
					items.push({
						uri: resourceset.item.href({ name: site, kind: "guides", slug: guide.slug }),
						name: `${site}/guides/${guide.slug}`,
						title: guide.frontmatter.title,
						description: guide.frontmatter.description,
					});
				}
			}
		}

		for (let page of await listCataloguePages()) {
			items.push({
				uri: absoluteUrl(page.markdownHref),
				name: page.markdownHref.replace(/^\/pkg\//, "").replace(/\.md$/, ""),
				title: page.title,
				description: page.summary,
			});
		}

		return items;
	},

	read: async (ctx) => {
		let site = findPackageSite(ctx.variables.name);
		let kind = site === null ? null : siteKind(site, ctx.variables.kind);
		if (site === null || kind === null) return null;
		return await itemMarkdown(site, kind, ctx.variables.slug);
	},
});
