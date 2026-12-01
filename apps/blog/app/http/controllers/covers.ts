/**
 * Serves a cover from an outside catalogue under the house's own path. The first request at an
 * edge fetches it once and the edge keeps it for a year, since a catalogue never changes the
 * image at a path; when the catalogue refuses, the browser is sent to fetch it there itself.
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

export default createAction(routes.covers, {
	/**
	 * Answers 404 for a path that is not a catalogue cover. Otherwise it streams the image with a
	 * year-long immutable policy, or redirects to the catalogue, uncached, when the catalogue
	 * answers with anything but an image, so a rate limit never sticks to the house's path.
	 */
	async handler(ctx) {
		let origin = originOf(ctx.params.path);
		if (origin === null) return new Response("Not Found", { status: 404 });

		let response = await fetch(origin, {
			cf: { cacheEverything: true, cacheTtl: ORIGIN_CACHE_TTL },
		}).catch(() => null);
		let type = response?.headers.get("Content-Type") ?? "";
		if (!response?.ok || !type.startsWith("image/")) {
			return redirect(origin, { headers: { "Cache-Control": "no-store" } });
		}

		ctx.cache(COVER_CACHE);
		let headers = new Headers({ "Content-Type": type });
		let length = response.headers.get("Content-Length");
		if (length !== null) headers.set("Content-Length", length);
		return new Response(response.body, { headers });
	},
});
