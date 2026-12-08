/**
 * Serves every cross-package guide as a resource a person can attach, listed in the order the
 * `/docs` sidebar shows them. A package's own guides are `item` resources of its site.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { createResource } from "@sdxc/mcp/server";

import resourceset from "~/app/mcp/resources";
import { listGuides, readGuide, sectionGuides } from "~/app/services/docs";

/** Lists every guide across the sections; reads one by its slug. */
export default createResource(resourceset.guide, {
	list: async () =>
		(await listGuides(null)).flatMap((section) =>
			sectionGuides(section).map((guide) => ({
				uri: resourceset.guide.href({ slug: guide.slug }),
				name: guide.slug,
				title: guide.frontmatter.title,
				description: guide.frontmatter.description,
			})),
		),

	read: async (ctx) => await readGuide(null, ctx.variables.slug),
});
