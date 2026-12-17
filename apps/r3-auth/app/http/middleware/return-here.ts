/**
 * Brings a person back to the page they opened once they have signed in. It is for the pages
 * something outside this server links to, such as a password manager sending someone to change a
 * password, where landing anywhere else would lose what they came for.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Middleware } from "remix/router";

import { setReturnTo } from "~/app/http/middleware/session";
import routes from "~/routes/web";

/**
 * Remembers the page when the guards after it answer by asking the person to sign in. Runs before
 * `requireSubject`; only a GET is remembered, since a submission cannot be opened again.
 */
export const returnHere: Middleware = async (ctx, next) => {
	let response = await next();
	if (ctx.request.method === "GET" && response.headers.get("location") === routes.authorize.href())
		setReturnTo(ctx.url.pathname);
	return response;
};

export default returnHere;
