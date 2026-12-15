/**
 * `/account/sessions` — the device list and the two revocations it offers. The list and
 * every revocation are scoped to the subject the guard resolved, and the page is served
 * no-store. Revoking the session this request arrived on ends it here too, dropping cookies.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { redirect } from "@sdxc/http/response";
import { isFailure } from "@sdxc/result";
import { validate } from "@sdxc/validate";
import { createController } from "remix/router";

import type { SessionRow } from "~/app/http/view-models/account-session";
import type { AppContext } from "~/app/initializers/router";

import subjectAccess from "~/app/http/middleware/access";
import requireSubject from "~/app/http/middleware/require-subject";
import { destroySession, getRefreshToken, unsetTokens } from "~/app/http/middleware/session";
import { SessionsIntentSchema } from "~/app/http/validators/account";
import { accountChrome } from "~/app/http/view-models/account-chrome";
import { toSessionRow } from "~/app/http/view-models/account-session";
import abilities from "~/app/policies/abilities";
import AccountLayout from "~/resources/layouts/account";
import SessionsView from "~/resources/views/account/sessions";
import routes from "~/routes/web";

/**
 * Headers that end the session in the browser as well as in the database.
 *
 * Clearing cookies alone is enough: the person is being sent to sign in again, and this
 * origin's storage and caches hold nothing that outlives that.
 */
const CLEAR_COOKIES: HeadersInit = { "Clear-Site-Data": '"cookies"' };

/** The page lists one person's devices and addresses, so it stays private to their browser. */
const NO_STORE: HeadersInit = { "Cache-Control": "no-store, private" };

/**
 * Resolves the public id of the session this browser is signed in with, from the refresh
 * token its cookie session holds, or `null` when it holds none that is still live.
 */
async function currentSessionId(ctx: AppContext): Promise<string | null> {
	let refreshToken = getRefreshToken();
	if (!refreshToken) return null;
	return (await ctx.models.sessions.findByRefreshToken(refreshToken))?.id ?? null;
}

/** Composes one session into the sentences its row and its confirmation show. */
function toViewRow(ctx: AppContext, session: SessionRow) {
	let t = ctx.intl.t;
	let name = t("sessions.name", { browser: session.browser, os: session.os });

	return {
		id: session.id,
		deviceType: session.deviceType,
		name,
		facts: [
			session.clientName,
			session.ip,
			t("sessions.lastAccessed", { date: session.lastAccessed }),
			t("sessions.expires", { date: session.expires }),
		].filter((fact) => fact !== null),
		isStale: session.isStale,
		confirmation: {
			title: t("sessions.confirm.revoke.title"),
			description: session.isCurrent
				? t("sessions.confirm.revoke.descriptionCurrent")
				: t("sessions.confirm.revoke.description", { device: name }),
			confirm: t("sessions.confirm.revoke.confirm"),
			cancel: t("sessions.confirm.cancel"),
		},
	};
}

async function sessionsPage(ctx: AppContext): Promise<Response> {
	let subject = ctx.subject;
	let t = ctx.intl.t;
	let [sessions, currentId] = await Promise.all([
		ctx.models.sessions.findBySubjectId(subject.id),
		currentSessionId(ctx),
	]);
	let rows = sessions.map((session) => toSessionRow(session, currentId, ctx.locale));
	let current = rows.find((row) => row.isCurrent);

	return await ctx.render(
		<AccountLayout
			assets={ctx.assets}
			{...accountChrome(ctx, {
				current: "sessions",
				heading: t("sessions.title"),
				description: t("sessions.description"),
				documentTitle: t("sessions.title"),
			})}
		>
			<SessionsView
				current={current ? toViewRow(ctx, current) : null}
				others={rows.filter((row) => !row.isCurrent).map((row) => toViewRow(ctx, row))}
				labels={{
					current: t("sessions.current"),
					others: t("sessions.others.title"),
					empty: t("sessions.empty"),
					noOthers: {
						title: t("sessions.others.empty.title"),
						description: t("sessions.others.empty.description"),
					},
					stale: t("sessions.stale"),
					device: {
						desktop: t("sessions.device.desktop"),
						mobile: t("sessions.device.mobile"),
						tablet: t("sessions.device.tablet"),
						unknown: t("sessions.device.unknown"),
					},
					revoke: t("sessions.actions.revoke"),
					revokeAll: t("sessions.actions.revokeAll"),
				}}
				revokeAll={{
					title: t("sessions.confirm.revokeAll.title"),
					description: t("sessions.confirm.revokeAll.description"),
					confirm: t("sessions.confirm.revokeAll.confirm"),
					cancel: t("sessions.confirm.cancel"),
				}}
			/>
		</AccountLayout>,
		{ headers: NO_STORE },
	);
}

/** Sends the browser back to the list, so a refresh re-runs the GET. */
function backToList(): Response {
	return redirect(routes.account.sessions.index.href(), { status: redirect.Status.SeeOther });
}

/**
 * Signs the browser out and sends it to the authorization endpoint.
 *
 * `destroySession()` runs last, since a destroyed session throws on any further access.
 */
function signOut(): Response {
	unsetTokens();
	destroySession();

	return redirect(routes.authorize.index.href(), {
		status: redirect.Status.SeeOther,
		headers: CLEAR_COOKIES,
	});
}

export default createController(routes.account.sessions, {
	middleware: [requireSubject, subjectAccess],
	actions: {
		/** GET /account/sessions — lists the subject's live sessions. */
		index: async (ctx) => {
			return await sessionsPage(ctx);
		},

		/**
		 * POST /account/sessions — revokes one session, or every session but this one. Both
		 * touch only the subject's own rows: the policy refuses another's session as not
		 * found, answered as a stale id is. The browser signs out once no row can refresh.
		 */
		action: async (ctx) => {
			let subject = ctx.subject;
			let current = await currentSessionId(ctx);

			let result = await validate(ctx.formData, SessionsIntentSchema);

			if (isFailure(result)) {
				ctx.log.note("session.revoke_invalid");
				return backToList();
			}

			let submitted = result.data;

			if (submitted.intent === "revoke-all") {
				let owned = await ctx.models.sessions.findBySubjectId(subject.id);
				let others = owned.filter((session) => session.id !== current);
				for (let session of others) await ctx.models.sessions.delete(session.id);

				ctx.log.set({ sessions: { revoked: others.length } });
				ctx.log.note("session.revoked_all");

				if (others.length === owned.length) return signOut();

				return backToList();
			}

			let target = await ctx.models.sessions.find(submitted.sessionId);

			if (
				!target ||
				isFailure(ctx.access.authorize(abilities.account.session.revoke, { session: target }))
			) {
				ctx.log.note("session.revoke_not_found");
				return backToList();
			}

			await ctx.models.sessions.delete(target.id);
			ctx.log.set({ sessions: { revoked: 1 } });
			ctx.log.note("session.revoked");

			if (target.id === current) return signOut();

			let remaining = await ctx.models.sessions.findBySubjectId(subject.id);
			if (remaining.length === 0) return signOut();

			return backToList();
		},
	},
});
