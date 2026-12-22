/**
 * Keeps the cookie that tells a page's scripts someone is signed in true to the session: set on
 * the first answer to a signed-in person that lacks it, cleared once their session is gone.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Middleware } from "remix/router";

import { createCookie } from "remix/cookie";

import { getAuthUser } from "~/app/http/middleware/auth";
import { getEnv } from "~/app/http/middleware/env";
import { SIGNED_IN_COOKIE } from "~/config/signed-in";

/** As long as browsers keep a cookie, in seconds: 400 days, past the session's year. */
const COOKIE_TTL_SECONDS = 400 * 24 * 60 * 60;

/**
 * Whether an answer is for one person: marked `no-store`, or the See Other a sign-in, a sign-out
 * or any write ends with. A cookie on anything else could be cached and reach everyone.
 */
function isPersonal(response: Response): boolean {
	if (response.status === 303) return true;
	return response.headers.get("cache-control")?.includes("no-store") ?? false;
}

/** Writes the cookie only when it disagrees with the session; runs inside the auth middleware. */
let signedInCookie: Middleware = async (ctx, next) => {
	let response = await next();
	if (!isPersonal(response)) return response;
	let cookie = createCookie(SIGNED_IN_COOKIE, {
		path: "/",
		maxAge: COOKIE_TTL_SECONDS,
		sameSite: "Lax",
		secure: getEnv("IS_PROD"),
	});
	let signedIn = getAuthUser() !== null;
	let marked = Boolean(await cookie.parse(ctx.request.headers.get("cookie")));
	if (signedIn === marked) return response;
	let answer = new Response(response.body, response);
	answer.headers.append(
		"set-cookie",
		signedIn ? await cookie.serialize("1") : await cookie.serialize("", { maxAge: 0 }),
	);
	return answer;
};

export default signedInCookie;
