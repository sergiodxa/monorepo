/**
 * `GET /pkg/:name/:kind/*slug` — one item of a package's content: a guide, a utility, a
 * component or a `@sdxc/ui` export, each drawn by its own page inside the package's site.
 * The gallery has no items: an icon opens in a dialog over it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import * as s from "remix/data-schema";
import { createAction } from "remix/router";

import type { AppContext } from "~/app/initializers/router";
import type { PackageKind, PackageSite } from "~/app/services/package-sites";

import notFound from "~/app/http/controllers/docs-not-found";
import { represent, representNotFound, slugFormat } from "~/app/http/representation";
import { buildPackagesNav, buildPackageSiteNav } from "~/app/services/navigation";
import { itemMarkdown } from "~/app/services/package-site-markdown";
import { findPackageSite, siteKind } from "~/app/services/package-sites";
import { THEMING_SLUG } from "~/app/services/theming";
import { isUiSubpath } from "~/app/services/ui-subpaths";
import { findFoundations } from "~/resources/content/foundations";
import routes from "~/routes/web";

/**
 * Renders the item, or its Markdown for a request that prefers it. A name, kind or slug that
 * names nothing is the not-found page inside the nearest site that exists.
 */
export default createAction(routes.pkg.item, async (ctx) => {
	let params = s.parse(
		s.object({
			name: s.string(),
			kind: s.string(),
			slug: s.string(),
			format: s.optional(s.string()),
		}),
		ctx.params,
	);
	let { slug, format } = slugFormat(params);
	let site = findPackageSite(params.name);
	let kind = site === null ? null : siteKind(site, params.kind);
	if (site === null || kind === null) {
		return await representNotFound(ctx.request, format, async () =>
			notFound(ctx, site === null ? await buildPackagesNav() : await buildPackageSiteNav(site)),
		);
	}

	return await represent(ctx.request, format, {
		html: () => renderItem(ctx, site, kind, slug),
		markdown: () => itemMarkdown(site, kind, slug),
	});
});

/** The page of one item, loading only the module that draws its kind. */
async function renderItem(
	ctx: AppContext,
	site: PackageSite,
	kind: PackageKind,
	slug: string,
): Promise<Response> {
	if (kind === "guides") return await guideItem(ctx, site, slug);
	if (kind === "utilities") {
		let { default: utilityPage } = await import("~/app/http/controllers/utility-show");
		return await utilityPage(ctx, site, slug);
	}
	if (kind === "components") {
		let { default: componentPage } = await import("~/app/http/controllers/component-show");
		return await componentPage(ctx, site, slug);
	}
	if (isUiSubpath(kind)) {
		let { default: uiExportPage } = await import("~/app/http/controllers/ui-export-show");
		return await uiExportPage(ctx, site, kind, slug);
	}
	return notFound(ctx, await buildPackageSiteNav(site));
}

/**
 * A guide of the package's site: `@sdxc/ui`'s theme contract and Foundations are drawn from
 * their records, and every other guide from its Markdown file.
 */
async function guideItem(ctx: AppContext, site: PackageSite, slug: string): Promise<Response> {
	let tree = await buildPackageSiteNav(site);

	if (site.name === "ui" && slug === THEMING_SLUG) {
		let { default: themingPage } = await import("~/app/http/controllers/ui-theming");
		return await themingPage(ctx, tree);
	}
	let foundations = site.name === "ui" ? findFoundations(slug) : null;
	if (foundations !== null) {
		let { default: foundationsPage } = await import("~/app/http/controllers/ui-foundations");
		return await foundationsPage(ctx, tree, foundations);
	}

	let { guidePage } = await import("~/app/http/controllers/docs-show");
	return await guidePage(ctx, site.name, slug, tree);
}
