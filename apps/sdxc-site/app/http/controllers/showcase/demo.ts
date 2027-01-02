/**
 * `/showcase/:slug/demo(/*page)` and its frames — the addresses demos used to answer on
 * sdxc.dev. Each one redirects to the same screen on the demo host, keeping the method
 * and the query string.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import * as s from "remix/data-schema";
import { createRedirectResponse } from "remix/response/redirect";
import { createAction } from "remix/router";

import defaultHandler from "~/app/http/controllers/default-handler";
import { findDemoKind } from "~/app/services/demos";
import { DEMOS_ORIGIN, demoHref } from "~/config/constants";
import routes from "~/routes/web";

/** The params every demo address carries; `page` is absent on a demo's home. */
const PARAMS = s.object({ slug: s.string(), page: s.optional(s.string()) });

/**
 * A permanent redirect that keeps the request's method and query string.
 *
 * @param path The new address, without a query.
 * @param url The address the request came in on.
 */
function moved(path: string, url: URL): Response {
	return createRedirectResponse(`${path}${url.search}`, 308);
}

/**
 * Sends a demo page to the demo host. A slug with no demo, such as an application in
 * production, answers the site's 404.
 */
export const showDemo = createAction(routes.showcase.demo, async (ctx) => {
	let { page, slug } = s.parse(PARAMS, ctx.params);
	if (findDemoKind(slug) === null) return defaultHandler(ctx);
	return moved(demoHref(slug, page), ctx.url);
});

/** Sends a demo form post to the same screen on the demo host. */
export const submitDemo = createAction(routes.showcase.demoAction, async (ctx) => {
	let { page, slug } = s.parse(PARAMS, ctx.params);
	if (findDemoKind(slug) === null) {
		return new Response("Not found.", {
			status: 404,
			headers: { "Content-Type": "text/plain; charset=utf-8" },
		});
	}
	return moved(demoHref(slug, page), ctx.url);
});

/** Sends a demo frame to the same fragment on the demo host. */
export const demoFrame = createAction(routes.showcase.demoFrame, async (ctx) => {
	let { part, slug } = s.parse(s.object({ slug: s.string(), part: s.string() }), ctx.params);
	if (findDemoKind(slug) === null) {
		return new Response("Not found.", {
			status: 404,
			headers: { "Content-Type": "text/plain; charset=utf-8" },
		});
	}
	return moved(`${demoHref(slug)}/frames/${part}`, ctx.url);
});

/** Sends a demo stream to the same live part on the demo host. */
export const demoStream = createAction(routes.showcase.demoStream, async (ctx) => {
	let { part, slug } = s.parse(s.object({ slug: s.string(), part: s.string() }), ctx.params);
	if (findDemoKind(slug) === null) {
		return new Response("Not found.", {
			status: 404,
			headers: { "Content-Type": "text/plain; charset=utf-8" },
		});
	}
	return moved(`${demoHref(slug)}/streams/${part}`, ctx.url);
});

/** Sends a demo file to the same download on the demo host. */
export const demoFile = createAction(routes.showcase.demoFile, async (ctx) => {
	let { part, slug } = s.parse(s.object({ slug: s.string(), part: s.string() }), ctx.params);
	if (findDemoKind(slug) === null) {
		return new Response("Not found.", {
			status: 404,
			headers: { "Content-Type": "text/plain; charset=utf-8" },
		});
	}
	return moved(`${demoHref(slug)}/files/${part}`, ctx.url);
});

/** Sends a demo clip to the demo host, which answers byte ranges. */
export const demoMedia = createAction(routes.showcase.media, (ctx) => {
	let { file } = s.parse(s.object({ file: s.string() }), ctx.params);
	return moved(`${DEMOS_ORIGIN}/media/${file}`, ctx.url);
});
