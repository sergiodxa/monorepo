/**
 * `GET /pkg/icons/gallery` — every `@sdxc/icons` icon as a gallery: how to render an icon, the
 * credit to Lucide, who draws every one of them, and every icon in one grid narrowed by
 * `?q=`. The filter is a plain form, so a narrowed grid has an address and needs no script.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { AppContext } from "~/app/initializers/router";
import type { Anchor } from "~/app/services/article";
import type { PackageSite } from "~/app/services/package-sites";

import { withBundleCache } from "~/app/http/caching";
import { readIconStyle } from "~/app/http/validators/icon-style";
import { packageSchema, seo, trailSchema } from "~/app/initializers/seo";
import { adsDayTag } from "~/app/services/ads";
import { listIcons } from "~/app/services/icons";
import { buildPackageSiteNav } from "~/app/services/navigation";
import { pkgHref, pkgMarkdownHref } from "~/app/services/package-sites";
import { PACKAGE_MANAGER_KEY, rememberedTab } from "~/app/services/remembered-tabs";
import { absoluteUrl } from "~/config/constants";
import { isFeedbackSent } from "~/resources/components/docs-feedback-block";
import DocsLayout from "~/resources/layouts/docs";
import DocumentLayout from "~/resources/layouts/document";
import IconsGalleryView from "~/resources/views/icons-gallery";

/** The package directory this page is the reference for. */
const PACKAGE = "icons";

/** Where the package's source is read. */
const SOURCE_URL = "https://github.com/sergiodxa/monorepo/tree/main/packages/icons";

/** Every heading the page holds, for the "On this page" rail. */
const ANCHORS: Anchor[] = [
	{ id: "usage", text: "Usage", level: 2 },
	{ id: "icons", text: "Icons", level: 2 },
];

/**
 * Renders the gallery. `?q=` hides the icons whose name and tags miss a word of it, and the
 * customization parameters restyle every tile; the query string is part of the page's
 * validator, so one narrowed or restyled grid never answers for another.
 */
export default async function galleryPage(ctx: AppContext, site: PackageSite) {
	let tree = await buildPackageSiteNav(site);
	let { entry } = site;

	let query = ctx.url.searchParams.get("q")?.trim() ?? "";
	let style = readIconStyle(ctx.url.searchParams);
	let icons = listIcons();
	let manager = rememberedTab(ctx.request.headers.get("Cookie"), PACKAGE_MANAGER_KEY);
	let markdownHref = pkgMarkdownHref.list(PACKAGE, "gallery");
	let activePath = pkgHref.list("icons", "gallery");
	let canonical = seo.canonical(activePath);

	return await withBundleCache(
		ctx.request,
		async () => {
			let response = ctx.render(
				<DocumentLayout
					assets={ctx.assets}
					title={`Gallery — ${entry.name}`}
					description={entry.description}
					canonical={absoluteUrl(activePath)}
					og={{ type: "article" }}
					schema={[
						packageSchema({
							name: entry.name,
							description: entry.description,
							url: canonical,
							license: entry.license,
						}),
						trailSchema(
							[
								{ name: "Packages", url: pkgHref.index() },
								{ name: entry.name, url: pkgHref.site(PACKAGE) },
							],
							{ name: "Gallery", url: canonical },
						),
					]}
					siteFooter={false}
				>
					<DocsLayout
						tree={tree}
						activePath={pkgHref.list("icons", "gallery")}
						anchors={ANCHORS}
						feedback={{ sent: isFeedbackSent(ctx.url) }}
					>
						<IconsGalleryView
							name={entry.name}
							description={entry.description}
							packages={[entry.name, ...entry.peers]}
							manager={manager}
							packageHref={pkgHref.site(PACKAGE)}
							href={activePath}
							markdownHref={markdownHref}
							markdownUrl={absoluteUrl(markdownHref)}
							sourceUrl={SOURCE_URL}
							icons={icons}
							query={query}
							style={style}
						/>
					</DocsLayout>
				</DocumentLayout>,
			);

			return response;
		},
		`${adsDayTag()}:${ctx.url.search}`,
	);
}
