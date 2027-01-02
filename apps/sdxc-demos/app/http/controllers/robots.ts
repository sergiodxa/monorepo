/**
 * `GET /robots.txt` on the demo host. Every demo is an invented product, so the file
 * asks crawlers to leave the whole host alone.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { createAction } from "remix/router";

import routes from "~/routes/web";

/** The crawl rules every demo host answers with. */
const ROBOTS = "User-agent: *\nDisallow: /\n";

/** Answers the demo host's robots file. */
export default createAction(routes.robots, () => {
	return new Response(ROBOTS, {
		headers: { "Content-Type": "text/plain; charset=utf-8" },
	});
});
