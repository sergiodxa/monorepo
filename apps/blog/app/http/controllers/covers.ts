/**
 * Serves a cover from an outside catalogue to the blog's own pages. The first request at an edge
 * fetches it once and the edge keeps it for a year; other sites, and any refusal from the
 * catalogue, are sent to the catalogue's own image server instead.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { redirect } from "@sdxc/http/response";
import { createAction } from "remix/router";

import { originOf } from "~/app/services/covers";
import routes from "~/routes/web";

/** A cover never changes at its path, so every cache may keep it for a year. */
const COVER_CACHE = "public, max-age=31536000, immutable";

/** How long the edge keeps the Worker's own fetch of a cover, in seconds. */
const ORIGIN_CACHE_TTL = 31_536_000;

/**
 * Whether the request came from another site's page, which should load the catalogue's image
 * directly. Browsers say so in `Sec-Fetch-Site`; one that omits it is judged by its `Referer`.
 * A subdomain counts as another site, so only the blog's own origin is served.
 *
 * @param request The cover request.
 */
function isForeign(request: Request): boolean {
	let site = request.headers.get("Sec-Fetch-Site");
	if (site !== null) return site === "cross-site" || site === "same-site";
	let referer = request.headers.get("Referer");
	if (referer === null || !URL.canParse(referer)) return false;
	return new URL(referer).origin !== new URL(request.url).origin;
}

/**
 * Sends the browser to the catalogue's own image, uncached, so neither another site nor a
 * passing refusal from the catalogue sticks to the blog's path.
 *
 * @param origin The catalogue URL of the cover.
 */
function toCatalogue(origin: string): Response {
	return redirect(origin, { headers: { "Cache-Control": "no-store" } });
}

export default createAction(routes.covers, {
	/**
	 * Answers 404 for a path that is not a catalogue cover and sends other sites to the catalogue.
	 * For the blog's pages it streams the image with a year-long immutable policy and a
	 * same-origin resource policy, which keeps browsers from showing a cached copy elsewhere.
	 */
	async handler(ctx) {
		let origin = originOf(ctx.params.path);
		if (origin === null) return new Response("Not Found", { status: 404 });
		if (isForeign(ctx.request)) return toCatalogue(origin);

		let response = await fetch(origin, {
			cf: { cacheEverything: true, cacheTtl: ORIGIN_CACHE_TTL },
		}).catch(() => null);
		let type = response?.headers.get("Content-Type") ?? "";
		if (!response?.ok || !type.startsWith("image/")) return toCatalogue(origin);

		ctx.cache(COVER_CACHE);
		let headers = new Headers({
			"Content-Type": type,
			"Cross-Origin-Resource-Policy": "same-origin",
		});
		let length = response.headers.get("Content-Length");
		if (length !== null) headers.set("Content-Length", length);
		return new Response(response.body, { headers });
	},
});
