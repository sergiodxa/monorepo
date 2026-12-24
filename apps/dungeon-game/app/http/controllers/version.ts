/**
 * `GET /version`: the build being served, which a game left open asks for to know whether it fell
 * behind. Every answer comes from the Worker, so it is current from the moment a deploy finishes.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { createAction } from "remix/router";

import { BUILD } from "~/app/initializers/build";
import routes from "~/routes/web";

/** Answers `{ "build": "…" }`, or a null build on the dev server. */
export default createAction(routes.version, () =>
	Response.json({ build: BUILD }, { headers: { "cache-control": "no-store" } }),
);
