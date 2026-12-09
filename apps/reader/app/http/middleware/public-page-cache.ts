/**
 * Declares the deploy-lifetime edge policy for a public landing or docs page and
 * merges `Accept-Language` into its `Vary`. Signed-in visitors are refused by the
 * workers-cache middleware; anything with its own cache policy, a cookie, or a
 * non-HTML status passes through unchanged.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Middleware } from "remix/router";

import { vary } from "@sdxc/http/cache";

import { STATIC_PAGE, TAGS } from "~/app/initializers/cache";

/**
 * The request header a public page's markup depends on for anonymous visitors:
 * `Accept-Language` picks the language when no language cookie is set.
 */
const VARY_ON = ["Accept-Language"];

/**
 * Declares {@link STATIC_PAGE} under {@link TAGS.bundle} for a fresh `200` HTML
 * page and merges language into its `Vary`. Map it in front of a public page's
 * controller.
 */
export default function publicPageCache(): Middleware {
	return async (context, next) => {
		let response = await next();
		if (!isStorable(context.request, response)) return response;

		context.cache(STATIC_PAGE, TAGS.bundle());

		let headers = new Headers(response.headers);
		vary(headers, VARY_ON);

		return new Response(response.body, {
			status: response.status,
			statusText: response.statusText,
			headers,
		});
	};
}

/**
 * Whether the edge may keep the response: a `GET` answered by a `200` HTML page
 * that states no cache policy of its own and sets no cookie.
 */
function isStorable(request: Request, response: Response): boolean {
	if (request.method !== "GET") return false;
	if (response.status !== 200) return false;
	if (response.headers.has("Cache-Control")) return false;
	if (response.headers.has("Set-Cookie")) return false;

	let contentType = response.headers.get("Content-Type") ?? "";
	return contentType.split(";", 1)[0]?.trim().toLowerCase() === "text/html";
}
