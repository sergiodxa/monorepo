/**
 * `GET /api/*` and `GET /docs/packages/*` — the package reference's former addresses. Each
 * answers a permanent redirect to its page under `/pkg` in one hop, its `.md` twin and query
 * string kept, so a bookmark, an indexed result or an old README link still lands.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { createRedirectResponse } from "remix/response/redirect";
import { createAction } from "remix/router";

import { legacyTarget } from "~/app/services/legacy-urls";
import { pkgHref } from "~/app/services/package-sites";
import routes from "~/routes/web";

/** Sends an address under `/api` to its `/pkg` page. */
export const legacyApi = createAction(routes.legacyApi.api, (ctx) => {
	return createRedirectResponse(
		legacyTarget(ctx.url.pathname, ctx.url.search) ?? pkgHref.index(),
		301,
	);
});

/** Sends an address under `/docs/packages` to its `/pkg` page, skipping the `/api` hop. */
export const legacyPackages = createAction(routes.legacyApi.packages, (ctx) => {
	return createRedirectResponse(
		legacyTarget(ctx.url.pathname, ctx.url.search) ?? pkgHref.index(),
		301,
	);
});
