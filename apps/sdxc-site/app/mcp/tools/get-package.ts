/**
 * Answers `get_package`: one package in full, its README plus the facts its manifest states.
 * A name written with the `@sdxc/` scope, as a model that learned it from an import writes
 * it, is the same ask as the bare name.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { createTool, ToolError } from "@sdxc/mcp/server";

import toolset from "~/app/mcp/tools";
import { pkgHref } from "~/app/services/package-sites";
import { findPackage, listApplicationsUsing, readPackageReadme } from "~/app/services/packages";
import { recordSiteEvent } from "~/app/services/site-events";
import { absoluteUrl } from "~/config/constants";
import routes from "~/routes/web";

/** Reads the package, or refuses an unknown name with where to look instead. */
export default createTool(toolset.getPackage, async (ctx) => {
	let name = ctx.input.name.replace(/^@sdxc\//, "");
	recordSiteEvent({ tool: { name: "get_package", package: name } });
	let entry = findPackage(name);

	if (entry === null) {
		throw new ToolError(
			`No published package called "${ctx.input.name}". Call search_packages to find one, or list_packages to see the whole set.`,
		);
	}

	return {
		name: entry.name,
		description: entry.description,
		deprecated: entry.deprecated
			? { reason: entry.deprecated.reason, useInstead: entry.deprecated.replacement }
			: null,
		install: ["npm add", entry.name, ...entry.peers].join(" "),
		subpaths: entry.subpaths.map((subpath) =>
			subpath === "." ? entry.name : `${entry.name}${subpath.slice(1)}`,
		),
		installsWith: entry.internalDependencies.map((directory) => `@sdxc/${directory}`),
		dependsOn: entry.externalDependencies,
		usedBy: listApplicationsUsing(entry.name),
		url: absoluteUrl(pkgHref.site(entry.directory)),
		markdownUrl: absoluteUrl(routes.pkg.show.href({ name: entry.directory, format: "md" })),
		readme: (await readPackageReadme(entry.directory)) ?? null,
	};
});
