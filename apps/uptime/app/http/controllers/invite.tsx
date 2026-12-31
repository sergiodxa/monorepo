/**
 * Public accept-invite page. Requires `requireUser` (anonymous visitors are bounced
 * through sign-in and land back here via the `returnTo` cookie). Accepting is a side
 * effect of the GET itself — visiting the link IS accepting it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { redirect } from "@sdxc/http/response";
import { unwrap } from "@sdxc/result";
import * as s from "remix/data-schema";
import { createAction } from "remix/router";

import { getViewer } from "~/app/http/middleware/auth";
import requireUser from "~/app/http/middleware/require-user";
import DocumentLayout from "~/resources/layouts/document";
import RefusedView from "~/resources/views/auth/refused";
import routes from "~/routes/web";

/** GET /invite/:inviteId — accepts a team invite for the signed-in account. */
export default createAction(routes.invite, {
	middleware: [requireUser],
	handler: async (ctx) => {
		let viewer = getViewer();
		if (!viewer) throw new Error("requireUser must run before this handler");

		let { inviteId } = s.parse(s.object({ inviteId: s.string() }), ctx.params);
		let invite = await ctx.models.invites.find(inviteId);

		let renderError = (message: string) =>
			ctx.render(
				<DocumentLayout
					assets={ctx.assets}
					title={ctx.intl.t("page.acceptInvite.errors.pageTitle")}
					locale={ctx.locale}
				>
					<RefusedView
						title={ctx.intl.t("page.acceptInvite.errors.pageTitle")}
						message={message}
						homeLabel={ctx.intl.t("errors.backHome")}
					/>
				</DocumentLayout>,
				{ status: 400 },
			);

		if (!invite) return renderError(ctx.intl.t("page.acceptInvite.errors.notFound"));
		if (invite.accepted_at !== null) {
			return renderError(ctx.intl.t("page.acceptInvite.errors.gone"));
		}
		if (invite.email !== viewer.email) {
			return renderError(
				ctx.intl.t("page.acceptInvite.errors.wrongEmail", { email: invite.email }),
			);
		}

		unwrap(await ctx.models.invites.accept(invite.id, viewer.id));

		return redirect(routes.app.team.dashboard.index.href({ team: invite.team_id }), {
			status: redirect.Status.SeeOther,
		});
	},
});
