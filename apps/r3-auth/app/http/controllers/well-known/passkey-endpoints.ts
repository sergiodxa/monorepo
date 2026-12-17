/**
 * The passkey endpoints document. A password manager reads it to send a person straight to the
 * page where they add a passkey or look after the ones they have, which here is one page.
 *
 * @see https://www.w3.org/TR/passkey-endpoints/
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { ok } from "@sdxc/http/response/json";
import { createAction } from "remix/router";

import routes from "~/routes/web";

/** GET /.well-known/passkey-endpoints — absolute addresses on the host the request reached. */
export default createAction(routes.wellKnown.passkeyEndpoints, (ctx) => {
	let page = new URL(routes.account.passkeys.index.href(), ctx.url.origin).href;
	return ok({ enroll: page, manage: page });
});
