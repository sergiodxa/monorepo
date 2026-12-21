/**
 * An administrator opening one app as one person, with their permission: asking for it,
 * telling the person, starting a visit and ending it. The tokens of a visit name both people,
 * so nothing done in one looks like the person did it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Result } from "@sdxc/result";

import { toMs } from "@sdxc/duration";
import { failure, isFailure, success } from "@sdxc/result";

import type { AppContext } from "~/app/initializers/router";
import type { AuthModels } from "~/app/models";
import type { SupportRequestDetail } from "~/app/models/support-requests";
import type { AppScope } from "~/app/services/app-scopes";
import type { BrowserSession } from "~/app/services/browser-session";
import type { SelectClient, SelectSubject, SelectSupportRequest } from "~/database/schema";

import emails from "~/app/emails";
import { createOidcProvider } from "~/app/models/oidc-storage";
import { SUPPORT_VISIT_TTL, supportStatus } from "~/app/models/support-requests";
import { currentScope, offeredScopes, scopeLabels } from "~/app/services/app-scopes";
import { AUTH_SERVER_CLIENT_ID, ISSUER_HOST } from "~/config/oidc";
import routes from "~/routes/web";

/** How recent the administrator's two-step code must be when a visit opens. */
export const SUPPORT_PROOF_TTL = toMs("10 minutes");

/** Why a visit does not open, as the log records it. */
export type VisitRefusal =
	| "unknown"
	| "not_allowed"
	| "not_theirs"
	| "protected"
	| "not_connected"
	| "nothing_allowed"
	| "stale_proof";

/** A visit about to open: who it is as, with what access, and when it ends. */
export interface Visit {
	request: SupportRequestDetail;
	subject: SelectSubject;
	admin: SelectSubject;
	/** Epoch milliseconds. */
	endsAt: number;
}

/** Whether an app takes visits at all: it says where they start, and it is not this server. */
export function takesVisits(client: SelectClient): boolean {
	return client.support_uri !== null && client.id !== AUTH_SERVER_CLIENT_ID;
}

/** Whether an account can be visited; an administrator's never can. */
export function isVisitable(subject: SelectSubject): boolean {
	return subject.role !== "admin";
}

/** The apps of one person that can be opened as them: the ones they use that take visits. */
export async function visitableApps(
	models: AuthModels,
	subjectId: string,
): Promise<SelectClient[]> {
	let grants = await models.grants.findBySubjectId(subjectId);
	return grants.flatMap(({ client }) => (client && takesVisits(client) ? [client] : []));
}

/** Asks a person to allow a visit and mails them where to answer, in the language they chose. */
export async function askForSupport(
	ctx: AppContext,
	request: { subject: SelectSubject; client: SelectClient; reason: string; scopes: AppScope[] },
): Promise<SelectSupportRequest> {
	let { subject, client, reason, scopes } = request;
	let scope = scopes.map(({ name }) => name).join(" ");
	let asked = await ctx.models.supportRequests.ask({
		subjectId: subject.id,
		adminId: ctx.subject.id,
		clientId: client.id,
		reason,
		scope,
	});

	let queued = await ctx.email.queue(emails.supportRequested, {
		to: subject.email_address,
		props: {
			admin: ctx.subject.display_name,
			app: client.name,
			reason,
			permissions: scopes.map(({ label }) => label),
			answerBy: asked.answer_by,
			url: new URL(routes.account.support.index.href(), ISSUER_HOST).toString(),
		},
	});
	if (isFailure(queued)) {
		await ctx.models.supportRequests.end(asked.id);
		throw queued.error;
	}

	ctx.log.note("support.requested", { requestId: asked.id, scope });
	ctx.audit.admin("support.requested", { subjectId: subject.id, clientId: client.id });
	return asked;
}

/** Tells the administrator what the person answered, since it may come days after they asked. */
export async function notifyAnswer(ctx: AppContext, id: string, allowed: boolean): Promise<void> {
	let request = await ctx.models.supportRequests.findDetail(id);
	if (!request?.admin || !request.client || !request.subject) return;

	let subjectId = request.subject_id;
	let queued = await ctx.email.queue(emails.supportAnswered, {
		to: request.admin.email_address,
		props: {
			person: request.subject.display_name,
			app: request.client.name,
			allowed,
			openBy: request.open_by,
			url: new URL(routes.admin.subjectSupport.index.href({ subjectId }), ISSUER_HOST).toString(),
		},
	});
	if (isFailure(queued)) ctx.log.warn("support.answer_not_mailed", { error: queued.error.message });
}

/**
 * Checks everything a visit needs at the moment it opens: the request is still allowed, this
 * administrator made it and proved their second step recently, and the person still uses the
 * app. The app's own word is never enough, since the hint passes through it.
 */
export async function checkVisit(
	models: AuthModels,
	requestId: string,
	visitor: { clientId: string; session: BrowserSession | null },
): Promise<Result<Visit, Error & { reason: VisitRefusal }>> {
	let refuse = (reason: VisitRefusal) =>
		failure(Object.assign(new Error("The visit cannot be opened"), { reason }));

	let now = Date.now();
	let request = await models.supportRequests.findDetail(requestId);
	if (!request || request.client_id !== visitor.clientId) return refuse("unknown");

	let { admin, client, subject } = request;
	if (!admin || !client || !subject) return refuse("unknown");
	if (supportStatus(request, now) !== "allowed") return refuse("not_allowed");
	if (visitor.session?.subjectId !== admin.id || admin.role !== "admin") {
		return refuse("not_theirs");
	}
	if (!takesVisits(client) || !isVisitable(subject)) return refuse("protected");
	if (!(await models.grants.hasConsented(subject.id, client.id))) return refuse("not_connected");

	if (!(await currentScope(models, client.id, request.scope))) return refuse("nothing_allowed");

	let { secondFactorAt } = visitor.session;
	if (secondFactorAt === null || now - secondFactorAt > SUPPORT_PROOF_TTL) {
		return refuse("stale_proof");
	}

	return success({ request, subject, admin, endsAt: now + SUPPORT_VISIT_TTL });
}

/** Tells the person that someone is in their account now, and where to end it. */
export async function notifyVisit(ctx: AppContext, visit: Visit): Promise<void> {
	let { request, subject, admin, endsAt } = visit;
	let offered = request.client ? await offeredScopes(ctx, request.client) : [];
	let queued = await ctx.email.queue(emails.supportStarted, {
		to: subject.email_address,
		props: {
			admin: admin.display_name,
			app: request.client?.name ?? request.client_id,
			permissions: scopeLabels(offered, request.scope),
			endsAt,
			url: new URL(routes.account.support.index.href(), ISSUER_HOST).toString(),
		},
	});
	if (isFailure(queued)) ctx.log.warn("support.visit_not_mailed", { error: queued.error.message });
}

/**
 * Ends a request and any visit open on it, telling the app so it ends its own session too. The
 * request ends first: from then on a token of the visit is refused whatever else fails.
 *
 * @returns Whether the request was still open.
 */
export async function endSupport(models: AuthModels, request: SelectSupportRequest) {
	let ended = await models.supportRequests.end(request.id);
	let visits = await models.sessions.findBySupportRequest(request.id);
	await models.sessions.deleteBySupportRequest(request.id);

	await createOidcProvider(models).deliverBackchannelLogoutTokens(
		request.subject_id,
		visits.flatMap(({ id, client }) =>
			client
				? [
						{
							sessionId: id,
							clientId: client.id,
							backchannelLogoutUri: client.backchannel_logout_uri,
							backchannelLogoutSessionRequired: client.backchannel_logout_session_required,
							frontchannelLogoutUri: null,
							frontchannelLogoutSessionRequired: null,
							visit: true,
						},
					]
				: [],
		),
	);
	return ended;
}

/** Ends everything an administrator asked for, once they are one no longer. */
export async function endSupportBy(models: AuthModels, adminId: string): Promise<void> {
	for (let request of await models.supportRequests.openByAdmin(adminId)) {
		await endSupport(models, request);
	}
}
