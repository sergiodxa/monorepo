/**
 * The cookie that remembers a signed-out reader between visits: a signed, random token set with
 * their first kudos or like, sent only to story pages, and stored nowhere but as a hash.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Cookie } from "remix/cookie";

import { createCookie } from "remix/cookie";

/** How long a reader's cookie lasts, in seconds: 400 days, the longest browsers keep one. */
const COOKIE_TTL_SECONDS = 400 * 24 * 60 * 60;

/**
 * Builds the reader's cookie.
 *
 * @param secret The `COOKIE_SESSION_SECRET` binding, which signs it.
 * @param secure Whether the site is served over HTTPS.
 */
export function readerCookie(secret: string, secure: boolean): Cookie {
	return createCookie("story-reader", {
		path: "/stories",
		maxAge: COOKIE_TTL_SECONDS,
		httpOnly: true,
		sameSite: "Lax",
		secure,
		secrets: [secret],
	});
}
