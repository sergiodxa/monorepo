/**
 * Serves every published package's API section as a resource: each export, by the entry point
 * it is imported from, as its `/pkg/<name>/api` page lists it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { createResource } from "@sdxc/mcp/server";

import resourceset from "~/app/mcp/resources";
import { apiMarkdown } from "~/app/services/package-site-markdown";
import { findPackageSite } from "~/app/services/package-sites";
import { listPackageGroups } from "~/app/services/packages";

/** Lists every package's API; reads one by the package's directory. */
export default createResource(resourceset.api, {
	list: () =>
		listPackageGroups().flatMap((group) =>
			group.packages.map((entry) => ({
				uri: resourceset.api.href({ name: entry.directory }),
				name: `${entry.name} API`,
				title: `${entry.name} API`,
				description: `Every export of ${entry.name}.`,
			})),
		),

	read: async (ctx) => {
		let site = findPackageSite(ctx.variables.name);
		return site === null ? null : await apiMarkdown(site);
	},
});
