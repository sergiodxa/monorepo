/**
 * An AI tool asking to use one of a person's apps. It checks the tool and where it wants its answer,
 * has the person sign in the way that app requires, and shows who asks, for what. Nothing is given
 * until the person answers.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { randomToken } from "@sdxc/crypto";
import { redirect } from "@sdxc/http/response";
import { isFailure } from "@sdxc/result";
import { validate } from "@sdxc/validate";

import type { AgentRequestState } from "~/app/http/middleware/session";
import type { AppContext } from "~/app/initializers/router";
import type { AgentScope } from "~/app/services/agent-scopes";
import type { BrowserSession } from "~/app/services/browser-session";
import type { SelectClient, SelectSubject } from "~/database/schema";

import { setAgentRequest, setReturnTo } from "~/app/http/middleware/session";
import { authorizationResponse } from "~/app/http/responses/authorization-response";
import { brokenLinkPage } from "~/app/http/responses/broken-link-page";
import { admitSignIn } from "~/app/http/responses/page-policy";
import { AgentQuerySchema } from "~/app/http/validators/agent";
import { acceptsRedirect, agentHost, isLoopback, readAgent } from "~/app/services/agent-document";
import { askedScopes, offeredScopes } from "~/app/services/agent-scopes";
import { logoSrc } from "~/app/services/logo-url";
import { personLetter } from "~/app/services/person-letter";
import { pictureSrc } from "~/app/services/picture-url";
import { normalizeResource } from "~/app/services/resource-uri";
import { isFresh } from "~/app/services/sign-in-age";
import { AGENT_ISSUER } from "~/config/agents";
import { MFA_CONTEXT } from "~/config/oidc";
import DocumentLayout from "~/resources/layouts/document";
import AgentRequestView from "~/resources/views/agent-request";
import routes from "~/routes/web";

/** Sends the outcome back to the tool, under the issuer it read this server's metadata from. */
export async function answerAgent(
	ctx: AppContext,
	{ redirectUri, state }: { redirectUri: string; state?: string },
	params: Record<string, string>,
): Promise<Response> {
	let fields = state === undefined ? params : { ...params, state };
	return await authorizationResponse(ctx, redirectUri, fields, "query", AGENT_ISSUER);
}

/**
 * Has the person sign in as strictly as the app asks, then come back to this same request.
 * `prompt` is left out of the way back, since signing in is what it asked for.
 */
function signInFirst(ctx: AppContext, app: SelectClient, again: boolean): Response {
	let back = new URL(ctx.url);
	back.searchParams.delete("prompt");
	setReturnTo(back.pathname + back.search);

	let searchParams: Record<string, string> = {};
	if (app.second_factor_required === "true") searchParams.acr_values = MFA_CONTEXT;
	let maxAge = again ? 0 : app.sign_in_max_age;
	if (maxAge !== null) searchParams.max_age = String(maxAge);

	ctx.log.note("agent.sign_in_first");
	return redirect(routes.authorize.href(null, { searchParams }), {
		status: redirect.Status.SeeOther,
	});
}

/** Whether how and when this browser signed in is enough for the app. */
function meets(app: SelectClient, session: BrowserSession): boolean {
	let twoSteps = app.second_factor_required === "true";
	if (twoSteps && session.secondFactorAt === null) return false;
	let provedAt = session.secondFactorAt ?? session.authenticatedAt;
	return isFresh(provedAt, app.sign_in_max_age ?? undefined, Date.now());
}

/**
 * GET /authorize from a tool. Until its document vouches for the return address, a refusal is a
 * page here; afterwards the tool is told, so it can say something useful.
 */
export async function agentRequest(
	ctx: AppContext,
	agentId: string,
	session: BrowserSession | null,
): Promise<Response> {
	ctx.log.set({ agent: { id: agentId } });

	let read = await readAgent(agentId);
	if (isFailure(read)) {
		ctx.log.note("agent.document_refused", { reason: read.error.message });
		return brokenLinkPage(ctx, null);
	}

	let agent = read.data;
	let redirectUri = ctx.url.searchParams.get("redirect_uri") ?? "";
	if (!acceptsRedirect(agent, redirectUri)) {
		ctx.log.note("agent.redirect_uri_refused", { redirectUri: redirectUri.split("?", 1)[0] });
		return brokenLinkPage(ctx, null);
	}

	let refuse = async (error: string, description: string) => {
		ctx.log.set({ oidc: { error } });
		let state = ctx.url.searchParams.get("state") ?? undefined;
		return await answerAgent(
			ctx,
			{ redirectUri, state },
			{ error, error_description: description },
		);
	};

	let result = await validate(ctx.url.searchParams, AgentQuerySchema);
	if (isFailure(result)) {
		return await refuse(
			"invalid_request",
			"A code response and an S256 code_challenge are required",
		);
	}

	let query = result.data;
	let resource = query.resource ? normalizeResource(query.resource) : null;
	let app = resource ? await ctx.models.clients.findBy({ resource_uri: resource }) : null;
	if (!resource || !app) {
		return await refuse("invalid_target", "The resource is not an app this server knows");
	}
	ctx.log.set({ client: { id: app.id } });

	if (query.prompt.includes("none")) {
		return await refuse("interaction_required", "The person is asked every time");
	}

	let again = query.prompt.includes("login");
	if (!session || again || !meets(app, session)) return signInFirst(ctx, app, again);

	let subject = await ctx.models.subjects.find(session.subjectId);
	if (!subject) return signInFirst(ctx, app, true);

	let offered = await offeredScopes(ctx, app);
	let scopes = askedScopes(offered, query.scope);
	let request: AgentRequestState = {
		id: randomToken(),
		askedAt: Date.now(),
		subjectId: subject.id,
		agentId: agent.id,
		agentName: agent.name,
		clientId: app.id,
		resource,
		redirectUri,
		state: query.state,
		codeChallenge: query.code_challenge,
		scopes: scopes.map(({ name, label, makesChanges }) => ({ name, label, makesChanges })),
		offline: agent.renews || query.scope.includes("offline_access"),
	};
	setAgentRequest(request);
	ctx.log.note("agent.asked");

	return await requestPage(ctx, { request, scopes, app, subject });
}

/** The page itself: the app's mark, who asks, as whom, and the two answers. */
async function requestPage(
	ctx: AppContext,
	page: {
		request: AgentRequestState;
		scopes: AgentScope[];
		app: SelectClient;
		subject: SelectSubject;
	},
): Promise<Response> {
	let { request, scopes, app, subject } = page;
	let { redirectUri, agentName: agent, agentId } = request;
	admitSignIn(ctx, { logoUrl: logoSrc(app), redirectUri });

	let t = ctx.intl.t;
	let title = t("agentRequest.title", { agent, app: app.name });
	let local = isLoopback(redirectUri);

	let otherAccount = new URL(ctx.url);
	otherAccount.searchParams.set("prompt", "login");

	return await ctx.render(
		<DocumentLayout assets={ctx.assets} title={title}>
			<AgentRequestView
				app={{ name: app.name, logoUrl: logoSrc(app) }}
				account={{
					name: subject.display_name,
					email: subject.email_address,
					picture: pictureSrc(subject),
					letter: personLetter(subject),
				}}
				action={routes.agentAnswer.href()}
				requestId={request.id}
				otherAccountHref={otherAccount.pathname + otherAccount.search}
				title={title}
				description={t("agentRequest.description", { agent, host: agentHost(agentId) })}
				scopes={scopes}
				warning={local ? t("agentRequest.local", { agent }) : null}
				returnsTo={local ? null : t("agentRequest.returnsTo", { host: new URL(redirectUri).host })}
				labels={{
					signedInAs: t("agentRequest.signedInAs"),
					given: t("agentRequest.given"),
					alsoChoose: t("agentRequest.alsoChoose"),
					choose: t("agentRequest.choose"),
					allow: t("agentRequest.allow"),
					deny: t("agentRequest.deny"),
					otherAccount: t("agentRequest.otherAccount"),
					later: t("agentRequest.later"),
				}}
			/>
		</DocumentLayout>,
		{ headers: { "Cache-Control": "private, no-store" } },
	);
}
