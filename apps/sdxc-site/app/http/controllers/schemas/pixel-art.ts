/**
 * `GET /schemas/pixel-art/v1.json` — the JSON Schema of stored bitmaps and sprites, at the URL
 * its `$id` names, so an editor or a library in another language can reference it. The document is the one `@sdxc/pixel-art` ships, imported at build time.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { policy } from "@sdxc/http/cache";
import PIXEL_ART_SCHEMA from "@sdxc/pixel-art/schemas/v1.json" with { type: "json" };
import { createAction } from "remix/router";

import routes from "~/routes/web";

/**
 * The schema changes only with a deploy that upgrades `@sdxc/pixel-art`, so every cache may keep
 * it for a day and serve it for a week more while refreshing. Any origin may read it, since
 * schema tools in a browser fetch it cross-origin.
 */
export default createAction(routes.schemas.pixelArt, () => {
	let cacheControl = policy({
		visibility: "public",
		maxAge: "1 day",
		staleWhileRevalidate: "7 days",
	});

	return new Response(JSON.stringify(PIXEL_ART_SCHEMA), {
		headers: {
			"Access-Control-Allow-Origin": "*",
			"Cache-Control": cacheControl.toString(),
			"Content-Type": "application/schema+json",
		},
	});
});
