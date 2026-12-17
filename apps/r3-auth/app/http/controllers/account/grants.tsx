/**
 * `/account/grants` — the apps a subject has authorized, and the withdrawal of one. A
 * withdrawal removes the consent and the sessions it produced, so the person is signed
 * out of that app and must consent again to return.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { redirect } from "@sdxc/http/response";
import { isFailure } from "@sdxc/result";
import { validate } from "@sdxc/validate";
import { createController } from "remix/router";

import type { AppContext } from "~/app/initializers/router";

import subjectAccess from "~/app/http/middleware/access";
import requireSubject from "~/app/http/middleware/require-subject";
import { GrantsIntentSchema } from "~/app/http/validators/account";
import { accountChrome } from "~/app/http/view-models/account-chrome";
import { toGrantRow } from "~/app/http/view-models/account-grant";
import abilities from "~/app/policies/abilities";
import { AUTH_SERVER_CLIENT_ID } from "~/config/oidc";
import AccountLayout from "~/resources/layouts/account";
import GrantsView from "~/resources/views/account/grants";
import routes from "~/routes/web";

/**
 * Renders the list. This server's own consent stays out of it: the person is reading the page
 * through it, so it is nothing they authorized knowingly or could withdraw.
 */
async function grantsPage(ctx: AppContext): Promise<Response> {
	let subject = ctx.subject;
	let granted = await ctx.models.grants.findBySubjectId(subject.id);
	let grants = granted.filter((grant) => grant.client_id !== AUTH_SERVER_CLIENT_ID);
	let asked = await ctx.models.supportRequests.query().where({ subject_id: subject.id }).count();

	return await ctx.render(
		<AccountLayout
			assets={ctx.assets}
			{...accountChrome(ctx, {
				current: "grants",
				heading: ctx.intl.t("grants.title"),
				description: ctx.intl.t("grants.description"),
				documentTitle: ctx.intl.t("grants.title"),
			})}
		>
			<GrantsView
				support={
					asked > 0
						? {
								title: ctx.intl.t("support.title"),
								description: ctx.intl.t("support.description"),
								action: ctx.intl.t("grants.actions.support"),
							}
						: null
				}
				empty={{
					title: ctx.intl.t("grants.empty.title"),
					description: ctx.intl.t("grants.empty.description"),
				}}
				labels={{
					revoke: ctx.intl.t("grants.actions.revoke"),
				}}
				confirm={{
					title: ctx.intl.t("grants.confirm.revoke.title"),
					confirm: ctx.intl.t("grants.confirm.revoke.confirm"),
					cancel: ctx.intl.t("grants.confirm.cancel"),
				}}
				grants={grants.map((grant) => {
					let row = toGrantRow(grant, ctx.locale);
					return {
						...row,
						authorizedOn: ctx.intl.t("grants.authorizedOn", { date: row.authorizedOn }),
						confirmDescription: ctx.intl.t("grants.confirm.revoke.description", {
							client: row.clientName,
						}),
					};
				})}
			/>
		</AccountLayout>,
	);
}

export default createController(routes.account.grants, {
	middleware: [requireSubject, subjectAccess],
	actions: {
		/** GET /account/grants — lists the clients this subject has authorized. */
		index: async (ctx) => {
			return await grantsPage(ctx);
		},

		/**
		 * POST /account/grants — withdraws one consent, then the sessions it produced; with
		 * no interactive transactions, that order leaves at worst sessions that expire on
		 * their own. This server's own registration stays: it carries the current session.
		 */
		action: async (ctx) => {
			let subject = ctx.subject;

			let result = await validate(ctx.formData, GrantsIntentSchema);

			if (isFailure(result)) {
				ctx.log.note("grant.revoke_invalid");
				return backToList();
			}

			let clientId = result.data.clientId;
			ctx.log.set({ client: { id: clientId } });

			if (
				isFailure(
					ctx.access.authorize(abilities.account.grant.revoke, { client: { id: clientId } }),
				)
			) {
				ctx.log.note("grant.revoke_refused");
				return backToList();
			}

			let removed = await ctx.models.grants.deleteBySubjectAndClient(subject.id, clientId);

			if (removed === 0) {
				ctx.log.note("grant.not_found");
				return backToList();
			}

			let sessions = await ctx.models.sessions.deleteBySubjectAndClient(subject.id, clientId);

			ctx.log.set({ sessions: { revoked: sessions } });
			ctx.log.note("grant.revoked");

			return backToList();
		},
	},
});

/** Sends the browser back to the list, so a refresh re-runs the GET. */
function backToList(): Response {
	return redirect(routes.account.grants.index.href(), { status: redirect.Status.SeeOther });
}
