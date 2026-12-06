/**
 * The session the router keeps in a signed cookie. The bridge's cookie jar is what
 * carries that cookie between requests, since WebKit stores none for the window's
 * custom scheme.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { KeyValueStorage } from "@sdxc/desktop";

import { createCookie } from "remix/cookie";
import { session } from "remix/middleware/session";
import { createCookieSessionStorage } from "remix/session-storage/cookie";

import { sessionSecret } from "~/app/models/session-secret";

/** The session middleware, signing with the secret `storage` holds for this install. */
export function createSessionMiddleware(storage: KeyValueStorage) {
	let cookie = createCookie("__session", {
		secrets: [sessionSecret(storage)],
		sameSite: "lax",
		httpOnly: true,
		path: "/",
	});
	return session(cookie, createCookieSessionStorage());
}
