/**
 * `GET /showcase/:slug/demo(/*page)` — a complete sample personal site built from `@sdxc/ui`,
 * whose own router draws every page it has and its own 404 for the rest. Marked
 * `noindex, nofollow`, since each site and its owner are invented.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { RemixNode } from "remix/component";

import * as s from "remix/data-schema";
import { createAction } from "remix/router";

import type { DemoPersonalContext } from "~/resources/views/demo-personal";

import { cookieVariant, withStreamCache } from "~/app/http/caching";
import defaultHandler from "~/app/http/controllers/default-handler";
import { NOINDEX_NOFOLLOW } from "~/app/initializers/seo";
import DocumentLayout from "~/resources/layouts/document";
import { demoPersonalHref, findDemoPersonalSite } from "~/resources/views/demo-personal";
import routes from "~/routes/web";

/** The params a request carries; `page` is absent on the site's home. */
const PARAMS = s.object({ slug: s.string(), page: s.optional(s.string()) });

/**
 * Renders the page a path names, or the site's own 404 inside its frame. A stored copy is
 * kept per query and per value of the cookies the site reads.
 */
export default createAction(routes.showcase.demo, async (ctx) => {
	let { page, slug } = s.parse(PARAMS, ctx.params);
	let site = await findDemoPersonalSite(slug);
	if (site === null) return defaultHandler(ctx);

	let context = readContext(slug, page, ctx.url, ctx.request);
	let variant =
		site.cookies === undefined
			? ctx.url.search
			: `${ctx.url.search}|${cookieVariant(ctx.request.headers.get("Cookie"), site.cookies)}`;

	let drawn = await site.render(context);
	let title = drawn?.title ?? "Page not found";
	let body: RemixNode = drawn?.body ?? site.notFound(context);
	let status = drawn === null ? 404 : 200;

	let renderPage = async () =>
		ctx.render(
			<DocumentLayout
				assets={ctx.assets}
				title={title === site.name ? site.name : `${title} — ${site.name}`}
				description={site.description}
				robots={NOINDEX_NOFOLLOW}
				siteFooter={false}
			>
				{body}
			</DocumentLayout>,
			{ status },
		);
	if (status !== 200) return await renderPage();
	return await withStreamCache(ctx.request, variant, renderPage);
});

/**
 * The context one of a site's pages is drawn with, its path trimmed of slashes so `a/b/` and
 * `a/b` name the same page.
 */
export function readContext(
	slug: string,
	page: string | undefined,
	url: URL,
	request: Request,
): DemoPersonalContext {
	let path = (page ?? "").replace(/^\/+|\/+$/g, "");
	return {
		slug,
		path,
		segments: path === "" ? [] : path.split("/").map((segment) => decodeURIComponent(segment)),
		query: url.searchParams,
		href: demoPersonalHref(slug),
		request,
	};
}
