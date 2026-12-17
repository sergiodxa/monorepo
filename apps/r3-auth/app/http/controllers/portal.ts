/**
 * `GET /portal`: the link an app gives a person to look after their account here. It opens the page
 * the app names and remembers the way back, and someone signed out signs in first.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Middleware } from "remix/router";

import { redirect } from "@sdxc/http/response";
import { isFailure } from "@sdxc/result";
import { validate } from "@sdxc/validate";
import { createAction } from "remix/router";

import type { PortalPage } from "~/app/http/validators/portal";

import requireSubject from "~/app/http/middleware/require-subject";
import { setPortal, setReturnTo } from "~/app/http/middleware/session";
import { PORTAL_PAGES, PortalQuerySchema } from "~/app/http/validators/portal";
import { openPortal } from "~/app/services/portal";
import routes from "~/routes/web";

/** Where each page an app can name is. */
const PAGES: Record<PortalPage, string> = {
	profile: routes.account.profile.href(),
	"edit-profile": routes.account.profileEdit.index.href(),
	email: routes.account.email.index.href(),
	sessions: routes.account.sessions.index.href(),
	apps: routes.account.grants.index.href(),
	password: routes.account.password.index.href(),
	passkeys: routes.account.passkeys.index.href(),
	connections: routes.account.connections.index.href(),
	"two-step": routes.account.twoStep.index.href(),
	billing: routes.account.billing.href(),
	delete: routes.account.delete.index.href(),
};

/** The address of the page an app named, or the profile's for a name that is none of them. */
function pageHref(url: URL): string {
	let name = url.searchParams.get("page");
	return PAGES[PORTAL_PAGES.find((page) => page === name) ?? "profile"];
}

/**
 * Remembers the way back before anyone has to sign in, and has a sign-in end at the page the app
 * named. Runs before `requireSubject`, whose answer says whether one is needed.
 */
const rememberApp: Middleware = async (ctx, next) => {
	let query = await validate(ctx.url.searchParams, PortalQuerySchema);
	let { client_id, return_to } = isFailure(query) ? {} : query.data;
	let portal = await openPortal(ctx.models, client_id, return_to);
	if (return_to && !portal) ctx.log.note("portal.return_refused", { client_id });
	setPortal(portal);

	let response = await next();
	if (response.headers.get("location") === routes.authorize.href()) setReturnTo(pageHref(ctx.url));
	return response;
};

/** Opens the page the app named. */
export default createAction(routes.portal, {
	middleware: [rememberApp, requireSubject],
	handler: (ctx) => redirect(pageHref(ctx.url), { status: redirect.Status.SeeOther }),
});
