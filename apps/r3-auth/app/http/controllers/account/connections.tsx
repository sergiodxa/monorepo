/**
 * `/account/connections` — the accounts at other services the signed-in subject signs in
 * with: listing them, starting to connect another, and disconnecting one. A person may connect
 * several accounts of the same service, and any of them signs them in.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { redirect } from "@sdxc/http/response";
import { addressKey } from "@sdxc/rate-limit";
import { isFailure } from "@sdxc/result";
import { validate } from "@sdxc/validate";
import { createController } from "remix/router";

import type { AppContext } from "~/app/initializers/router";
import type { Connection } from "~/app/models/connections";
import type { LinkOutcome } from "~/app/services/github-login";

import subjectAccess from "~/app/http/middleware/access";
import { requireSecondStepWhenOn } from "~/app/http/middleware/require-second-step";
import requireSubject from "~/app/http/middleware/require-subject";
import { admitGitHubForm } from "~/app/http/responses/page-policy";
import { ConnectionsIntentSchema } from "~/app/http/validators/account";
import { accountChrome } from "~/app/http/view-models/account-chrome";
import { describeConnection } from "~/app/http/view-models/connection";
import { removeConnection } from "~/app/services/connection-removal";
import { startGitHubLink } from "~/app/services/github-login";
import { spendRateLimit } from "~/app/services/rate-limit";
import { PROVIDERS } from "~/config/providers";
import AccountLayout from "~/resources/layouts/account";
import ConnectionsView from "~/resources/views/account/connections";
import routes from "~/routes/web";

/** The ways connecting can end that the page has a sentence for. */
const OUTCOMES: readonly LinkOutcome[] = ["connected", "already", "taken", "failed"];

/** How connecting just ended, read from the address the provider's answer led to. */
function readNotice(ctx: AppContext) {
	let outcome = OUTCOMES.find((known) => known === ctx.url.searchParams.get("result"));
	if (!outcome) return null;
	let good = outcome === "connected" || outcome === "already";
	return {
		color: good ? ("success" as const) : ("danger" as const),
		message: ctx.intl.t(`connections.results.${outcome}`, { provider: PROVIDERS.github.name }),
	};
}

/** One connected account as its row shows it. */
function toConnection(ctx: AppContext, connection: Connection) {
	let t = ctx.intl.t;
	let { provider, account, connected, used } = describeConnection(ctx, connection);
	let name = account ?? t("connections.unnamed", { provider });

	return {
		id: connection.id,
		name,
		details: `${connected}\u00a0· ${used}`,
		disconnectDescription: t("connections.disconnect.description", { name }),
	};
}

/** Sends the browser back to the list, so a refresh re-runs the GET. */
function backToList(): Response {
	return redirect(routes.account.connections.index.href(), { status: redirect.Status.SeeOther });
}

export default createController(routes.account.connections, {
	middleware: [requireSubject, subjectAccess, requireSecondStepWhenOn],
	actions: {
		/** GET /account/connections — lists the connected accounts. */
		index: async (ctx) => {
			let t = ctx.intl.t;
			let connections = await ctx.models.connections.findBySubjectId(ctx.subject.id);
			admitGitHubForm(ctx);

			return await ctx.render(
				<AccountLayout
					assets={ctx.assets}
					{...await accountChrome(ctx, {
						current: "connections",
						heading: t("connections.title"),
						description: t("connections.description"),
						documentTitle: t("connections.title"),
					})}
				>
					<ConnectionsView
						notice={readNotice(ctx)}
						labels={{
							disconnect: {
								action: t("connections.disconnect.action"),
								title: t("connections.disconnect.title"),
								submit: t("connections.disconnect.submit"),
							},
							cancel: t("connections.cancel"),
						}}
						providers={Object.entries(PROVIDERS).map(([id, { name }]) => {
							let own = connections.filter((connection) => connection.provider === id);
							return {
								id,
								name,
								help: t("connections.count", { count: own.length }),
								connect: t(own.length > 0 ? "connections.another" : "connections.connect"),
								connections: own.map((connection) => toConnection(ctx, connection)),
							};
						})}
					/>
				</AccountLayout>,
				{ headers: { "Cache-Control": "private, no-store" } },
			);
		},

		/**
		 * POST /account/connections — goes to the provider to connect an account, or disconnects
		 * one. An id of someone else's connection changes nothing and lands back on the list.
		 */
		action: async (ctx) => {
			let limited = await spendRateLimit(ctx.limiters.login, addressKey(ctx.ip));
			if (limited) return limited;

			let subject = ctx.subject;
			let form = await validate(ctx.formData, ConnectionsIntentSchema);
			if (isFailure(form)) {
				ctx.log.note("connection.form_invalid");
				return backToList();
			}

			if (form.data.intent === "connect") {
				ctx.log.note("connection.link_started", { provider: form.data.provider });
				return await startGitHubLink(ctx, subject.id);
			}

			await removeConnection(ctx, subject, form.data.connectionId, "owner");
			return backToList();
		},
	},
});
