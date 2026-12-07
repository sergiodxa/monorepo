/**
 * The session the router keeps in a signed cookie, which WebKit stores for the app's
 * loopback origin and sends back with every page request, across windows and relaunches.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { createCookie } from "remix/cookie";
import { session } from "remix/middleware/session";
import { createCookieSessionStorage } from "remix/session-storage/cookie";

/** The session middleware, signing cookies with `secret`. */
export function createSessionMiddleware(secret: string) {
	let cookie = createCookie("__session", {
		secrets: [secret],
		sameSite: "lax",
		httpOnly: true,
		path: "/",
	});
	return session(cookie, createCookieSessionStorage());
}
