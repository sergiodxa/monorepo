/**
 * `POST /showcase/:slug/demo(/*page)` — a form posted to one of a personal site's pages, such
 * as a guestbook entry or reading preferences. The site reads it and names where the visitor
 * lands, and the answer is a `303` there, so a reload never posts twice.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import * as s from "remix/data-schema";
import { createAction } from "remix/router";

import { readContext } from "~/app/http/controllers/demo-personal/show";
import { findDemoPersonalSite } from "~/resources/views/demo-personal";
import routes from "~/routes/web";

/** The params a post carries; `page` is absent on the site's home. */
const PARAMS = s.object({ slug: s.string(), page: s.optional(s.string()) });

/**
 * Hands the post to the site and redirects where it says; a page that takes no posts, or a
 * site that takes none, answers `404`.
 */
export default createAction(routes.showcase.demoAction, async (ctx) => {
	let { page, slug } = s.parse(PARAMS, ctx.params);
	let site = await findDemoPersonalSite(slug);
	let context = readContext(slug, page, ctx.url, ctx.request);
	let redirect = await site?.submit?.({ ...context, form: ctx.formData });
	if (redirect === undefined || redirect === null) {
		return new Response("Not found.", {
			status: 404,
			headers: { "Content-Type": "text/plain; charset=utf-8" },
		});
	}
	let { cookies, location } =
		typeof redirect === "string" ? { location: redirect, cookies: [] } : redirect;
	let headers = new Headers({ Location: location });
	for (let cookie of cookies) headers.append("Set-Cookie", cookie);
	return new Response(null, { status: 303, headers });
});
