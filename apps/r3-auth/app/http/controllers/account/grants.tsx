/**
 * `/account/grants` — the apps a subject has authorized, the AI tools they connected to them, and
 * the withdrawal of either. Withdrawing an app removes the consent with the sessions and tools it
 * produced, so the person is signed out of it and must consent again to return.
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
import { toAgentRow } from "~/app/http/view-models/account-agent";
import { accountChrome } from "~/app/http/view-models/account-chrome";
import { toGrantRow } from "~/app/http/view-models/account-grant";
import { toSupportNotice } from "~/app/http/view-models/support-request";
import abilities from "~/app/policies/abilities";
import { offeredByApp } from "~/app/services/app-scopes";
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
	let connections = await ctx.models.agentConnections.findBySubjectId(subject.id);
	let offered = await offeredByApp(
		ctx,
		connections.map(({ client }) => client),
	);
	let asked = await ctx.models.supportRequests.query().where({ subject_id: subject.id }).count();

	return await ctx.render(
		<AccountLayout
			assets={ctx.assets}
			{...await accountChrome(ctx, {
				current: "grants",
				heading: ctx.intl.t("grants.title"),
				description: ctx.intl.t("grants.description"),
				documentTitle: ctx.intl.t("grants.title"),
			})}
		>
			<GrantsView
				waiting={toSupportNotice(ctx, await ctx.models.supportRequests.findWaiting(subject.id))}
				support={
					asked > 0
						? {
								title: ctx.intl.t("support.title"),
								description: ctx.intl.t("support.description"),
								action: ctx.intl.t("grants.actions.support"),
							}
						: null
				}
				agents={{
					title: ctx.intl.t("grants.agents.title"),
					description: ctx.intl.t("grants.agents.description"),
					disconnect: ctx.intl.t("grants.agents.disconnect"),
					cancel: ctx.intl.t("grants.confirm.cancel"),
					rows: connections.map((connection) =>
						toAgentRow(ctx, connection, offered.get(connection.client_id) ?? []),
					),
				}}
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
		 * POST /account/grants — disconnects a tool, or withdraws one consent and then the sessions
		 * and tools it produced; with no interactive transactions, that order leaves at worst ones
		 * that expire on their own. This server's own registration stays: it carries the current session.
		 */
		action: async (ctx) => {
			let subject = ctx.subject;

			let result = await validate(ctx.formData, GrantsIntentSchema);

			if (isFailure(result)) {
				ctx.log.note("grant.revoke_invalid");
				return backToList();
			}

			if (result.data.intent === "disconnect-agent") {
				let { connectionId } = result.data;
				let connection = await ctx.models.agentConnections.findBy({
					id: connectionId,
					subject_id: subject.id,
				});
				let ended = await ctx.models.agentConnections.deleteBySubjectAndId(
					subject.id,
					connectionId,
				);
				if (ended && connection) {
					ctx.audit.person("ai_tool.disconnected", subject.id, {
						clientId: connection.client_id,
						details: { tool: connection.agent_name },
					});
				}
				ctx.log.note(ended ? "agent.disconnected" : "agent.not_found", { connectionId });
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

			let agents = await ctx.models.agentConnections.deleteBySubjectAndClient(subject.id, clientId);

			ctx.log.set({ sessions: { revoked: sessions }, agents: { revoked: agents } });
			ctx.log.note("grant.revoked");
			ctx.audit.person("app.disconnected", subject.id, { clientId });

			return backToList();
		},
	},
});

/** Sends the browser back to the list, so a refresh re-runs the GET. */
function backToList(): Response {
	return redirect(routes.account.grants.index.href(), { status: redirect.Status.SeeOther });
}
