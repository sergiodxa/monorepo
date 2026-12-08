/**
 * Serves every published package's entry page as a resource, in the order the taxonomy lists
 * them: what the package is, how to install it, and its README's sections other than the API.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { createResource } from "@sdxc/mcp/server";

import resourceset from "~/app/mcp/resources";
import { siteMarkdown } from "~/app/services/package-site-markdown";
import { findPackageSite } from "~/app/services/package-sites";
import { listPackageGroups } from "~/app/services/packages";

/** Lists every package under its group; reads one by its directory. */
export default createResource(resourceset.package, {
	list: () =>
		listPackageGroups().flatMap((group) =>
			group.packages.map((entry) => ({
				uri: resourceset.package.href({ name: entry.directory }),
				name: entry.name,
				title: entry.name,
				description: entry.description,
			})),
		),

	read: async (ctx) => {
		let site = findPackageSite(ctx.variables.name);
		return site === null ? null : await siteMarkdown(site);
	},
});
