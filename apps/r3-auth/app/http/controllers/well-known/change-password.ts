/**
 * The well-known address for changing passwords. A password manager opens it on any site to send a
 * person straight to the right page, so it answers with nothing but the redirect.
 *
 * @see https://w3c.github.io/webappsec-change-password-url/
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { redirect } from "@sdxc/http/response";
import { createAction } from "remix/router";

import routes from "~/routes/web";

/** GET /.well-known/change-password — leads to the page, which asks for a sign-in when it needs one. */
export default createAction(routes.wellKnown.changePassword, () =>
	redirect(routes.account.password.index.href(), { status: redirect.Status.SeeOther }),
);
