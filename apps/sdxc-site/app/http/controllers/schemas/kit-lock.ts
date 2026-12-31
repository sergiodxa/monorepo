/**
 * `GET /schemas/kit-lock/v1.json` — the JSON Schema of one line of the sdxc lock file, at an address an
 * editor can reference without naming a release. The document is the one `@sdxc/kit` ships,
 * imported at build time and served as it is.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { policy } from "@sdxc/http/cache";
import LOCK_SCHEMA from "@sdxc/kit/lock.schema.json" with { type: "json" };
import { createAction } from "remix/router";

import routes from "~/routes/web";

/**
 * The schema changes only with a deploy that upgrades `@sdxc/kit`, so every cache may keep it
 * for a day and serve it for a week more while refreshing. Any origin may read it, since schema
 * tools in a browser fetch it cross-origin.
 */
export default createAction(routes.schemas.kitLock, () => {
	let cacheControl = policy({
		visibility: "public",
		maxAge: "1 day",
		staleWhileRevalidate: "7 days",
	});

	return new Response(JSON.stringify(LOCK_SCHEMA), {
		headers: {
			"Access-Control-Allow-Origin": "*",
			"Cache-Control": cacheControl.toString(),
			"Content-Type": "application/schema+json",
		},
	});
});
