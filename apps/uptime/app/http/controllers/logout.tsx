/**
 * Logout controller for `/logout`: the GET shows a confirmation page and the POST drops the
 * local session, redirects through the identity provider's RP-initiated logout endpoint, and
 * sends `Clear-Site-Data` so the browser clears what it cached for this origin.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { contextOf } from "@sdxc/auth/remix/context";
import { redirect } from "@sdxc/http/response";
import { isFailure, wrap } from "@sdxc/result";
import { createController } from "remix/router";
import { Session } from "remix/session";

import { getViewer } from "~/app/http/middleware/auth";
import { relyingParty } from "~/app/initializers/relying-party";
import DocumentLayout from "~/resources/layouts/document";
import LogoutView from "~/resources/views/auth/logout";
import routes from "~/routes/web";

/**
 * Tells the browser to drop every other copy of this origin's state, so a shared
 * machine keeps nothing readable behind after a sign-out.
 */
const LOGOUT_HEADERS = { "Clear-Site-Data": '"*"' };

export default createController(routes.logout, {
	actions: {
		/** GET /logout — confirmation page. */
		index(ctx) {
			return ctx.render(
				<DocumentLayout
					assets={ctx.assets}
					title={ctx.intl.t("page.logout.title")}
					locale={ctx.locale}
				>
					<LogoutView title={ctx.intl.t("page.logout.title")} cta={ctx.intl.t("page.logout.cta")} />
				</DocumentLayout>,
			);
		},

		/**
		 * POST /logout — drops the local session and signs out of the identity provider,
		 * whose `end_session_endpoint` the discovery document names. The local session is
		 * destroyed either way, so an unreachable provider still ends the session here. A support
		 * visit ends with it, and the visitor stays signed in to the provider as themselves.
		 */
		async action(ctx) {
			let visit = getViewer()?.visit;
			if (visit) await ctx.models.supportVisits.end(visit.id);

			let ended = await wrap(() =>
				relyingParty(ctx.url).endSession(contextOf(ctx), {
					returnTo: routes.home.href(),
					redirect: false,
				}),
			);

			if (isFailure(ended)) {
				ctx.log.warn("auth.end_session_failed", { message: ended.error.message });
				ctx.get(Session)?.destroy();

				return redirect(routes.home.href(), {
					status: redirect.Status.SeeOther,
					headers: LOGOUT_HEADERS,
				});
			}

			return redirect(ended.data, {
				status: redirect.Status.SeeOther,
				headers: LOGOUT_HEADERS,
			});
		},
	},
});
