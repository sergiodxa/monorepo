/**
 * Router middleware that sends a cookie back with its current value on every response, so its
 * `maxAge` counts from the latest request and the browser drops it after that long without one.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Cookie } from "@remix-run/cookie";
import type { Middleware } from "@remix-run/fetch-router";

/** The fields that tell a shared cache what to keep, the ones addressed to CDNs included. */
const CACHE_FIELDS = ["Cloudflare-CDN-Cache-Control", "CDN-Cache-Control", "Cache-Control"];

/**
 * Creates a middleware that renews `cookie` whenever the request carries it. The handler has the
 * last word: a response that already sets or clears the cookie is sent as it is, and so is one a
 * shared cache may keep, which keeps one visitor's value from reaching the next.
 *
 * @param cookie - The cookie to renew, with the `maxAge` it lives without a request.
 * @returns The middleware, which starts no cookie of its own.
 * @throws When the cookie has no positive `maxAge`, since there is nothing to renew.
 * @example
 * createRouter({ middleware: [rollingCookie(createCookie("visit", { maxAge: 1800 }))] });
 */
export function rollingCookie(cookie: Cookie): Middleware {
	if (!cookie.maxAge || cookie.maxAge <= 0) {
		throw new Error(`Cookie "${cookie.name}" needs a positive maxAge to be renewed.`);
	}

	return async function rollingCookieMiddleware(context, next) {
		let response = await next();

		let value = await cookie.parse(context.request.headers.get("Cookie"));
		if (!value) return response;
		if (response.status === 101) return response;
		if (setsCookie(response, cookie.name) || isShared(response)) return response;

		let renewed = new Response(response.body, response);
		renewed.headers.append("Set-Cookie", await cookie.serialize(value));
		return renewed;
	};
}

/** Whether a response already says what happens to the cookie. */
function setsCookie(response: Response, name: string): boolean {
	return response.headers.getSetCookie().some((header) => header.startsWith(`${name}=`));
}

/**
 * Whether a shared cache may keep a response for everybody. A field naming a lifetime shares it
 * unless it says `private` or `no-store`; one that names none is taken as an answer to one person.
 */
function isShared(response: Response): boolean {
	return CACHE_FIELDS.some((field) => {
		let value = response.headers.get(field);
		if (!value || /(^|[\s,])(private|no-store)\b/i.test(value)) return false;
		return /(^|[\s,])(public\b|(s-maxage|max-age)=)/i.test(value);
	});
}
