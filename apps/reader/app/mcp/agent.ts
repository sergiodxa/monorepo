/**
 * The credential every agent request is answered under: it reads the presented token, asks
 * the reader's own object what that token may do right now, and publishes the answer for
 * the tools and resources below it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { AnyRequestContext } from "@sdxc/mcp/server";
import type { Middleware, RequestContext } from "remix/router";

import { guard, requireToolAbility } from "@sdxc/authz/mcp";
import { access } from "@sdxc/authz/middleware/router";
import { getContext } from "remix/middleware/async-context";
import { createContextKey } from "remix/router";

import type { UserStore } from "~/app/models/user-store";
import type { Tier } from "~/app/services/entitlement";
import type { AgentScope } from "~/database/schema";

import { readAgentToken } from "~/app/mcp/token";
import { userStore } from "~/app/models/user-store";
import abilities from "~/app/policies/abilities";
import policy, { agentRole } from "~/app/policies/policy";
import routes from "~/routes/web";

/** Who the request is for, what it may do, and what the account is entitled to. */
export interface AgentIdentity {
	/** The reader's OIDC subject, which named the object this request was answered from. */
	subject: string;
	tokenId: string;
	scope: AgentScope;
	/** The tier the reader's row leases right now, as their object read it for this call. */
	tier: Tier;
}

/**
 * The verified agent behind the current request, published by {@link requireAgent} before
 * any tool or resource runs.
 */
export const Agent = createContextKey<AgentIdentity>();

/** One ability over the reader's library, which is all an agent's tools and resources exercise. */
type LibraryAbility = (typeof abilities.library)[keyof typeof abilities.library];

/** The scheme a refusal names, so a client that tried OAuth gets something it can report. */
const CHALLENGE = "Bearer";

/** How a bearer credential arrives, with the scheme matched however it was capitalized. */
const BEARER = /^Bearer\s+(.+)$/i;

/**
 * The verified agent a context carries.
 *
 * Absent means the credential middleware did not run, which is a mistake in how the route
 * was assembled rather than news about the caller, so it is raised where it was made.
 *
 * @param ctx - The request, tool call or resource read asking who it is for.
 */
export function agentOf(ctx: AnyRequestContext | RequestContext): AgentIdentity {
	let identity = ctx.get(Agent);
	if (identity === undefined) {
		throw new Error("requireAgent must run before anything reads the agent behind a request");
	}

	return identity;
}

/**
 * Binds the reader's policy for the verified agent: the tier their object leased as the
 * role and the token's scope as the ceiling, so a token never acts past its scope nor past
 * its holder. The library claims load before any tool runs, which is what `available` reads.
 */
export const agentAccess: Middleware = access(policy, {
	roles: (ctx) => [agentOf(ctx).tier],
	within: (ctx) => [agentRole(agentOf(ctx).scope)],
	load: [abilities.library],
});

/**
 * What a tool declares about the ability it exercises: hidden from a credential without it, and
 * refused as `library.changePosts is not permitted` when a client calls one from a list it kept.
 *
 * @param ability - The ability the tool exercises.
 * @example export default createTool(toolset.markRead, { ...needs(abilities.library.changePosts), handler });
 */
export function needs(ability: LibraryAbility) {
	return { ...guard(ability), middleware: [requireToolAbility(ability)] };
}

/**
 * What a resource declares about what it shows: absent from every list, and unknown when read,
 * for a credential missing any of the abilities its contents belong to.
 *
 * @param shown - Every ability the resource's contents belong to.
 */
export function shows(...shown: LibraryAbility[]) {
	let guards = shown.map((ability) => guard(ability));

	return {
		available: (ctx: AnyRequestContext) => guards.every((entry) => entry.available(ctx)),
	};
}

/** The verified agent, for code holding no context of its own. */
export function currentAgent(): AgentIdentity {
	return agentOf(getContext());
}

/**
 * The JSON body a refusal carries, in the two fields an OAuth client already reads.
 *
 * @param status - The status to answer with.
 * @param error - The machine-readable code.
 * @param description - The sentence a person debugging this reads.
 * @param headers - Anything the status itself requires, such as a challenge.
 */
function refuse(
	status: number,
	error: string,
	description: string,
	headers: Record<string, string> = {},
): Response {
	return new Response(JSON.stringify({ error, error_description: description }), {
		status,
		headers: { "Content-Type": "application/json", ...headers },
	});
}

/** The token a request presented, or `null` for one carrying no bearer credential. */
function presented(ctx: RequestContext): string | null {
	let header = ctx.request.headers.get("Authorization");
	if (header === null) return null;

	let found = BEARER.exec(header.trim());
	return found?.[1]?.trim() ?? null;
}

/**
 * Answers a refusal the reader's own object reported, in the status each reason deserves.
 * A token this deployment no longer honours is a credential problem and answers `401`; an
 * account whose plan does not carry this is a payment one and answers `403` naming the
 *
 * @param ctx - The request being refused, read for its dictionary.
 * @param reason - What the object said.
 */
function refusal(
	ctx: RequestContext,
	reason: Extract<UserStore.AgentAuthorization, { ok: false }>["reason"],
): Response {
	if (reason === "tier") {
		return refuse(
			403,
			"insufficient_plan",
			ctx.intl.t("agent.refused.tier", { url: routes.settings.href() }),
		);
	}

	if (reason === "budget") {
		return refuse(429, "quota_exhausted", ctx.intl.t("agent.refused.budget"));
	}

	return refuse(401, "invalid_token", ctx.intl.t(`agent.refused.${reason}`), {
		"WWW-Authenticate": CHALLENGE,
	});
}

/**
 * Authenticates one agent request and publishes what it may do. The token names itself,
 * so the subject comes out of a signature verify rather than out of a table: a value this
 * deployment did not sign is refused before any object is woken.
 */
export let requireAgent: Middleware = async (ctx, next) => {
	let raw = presented(ctx);

	if (raw === null) {
		ctx.log.warn("mcp.refused", { reason: "no-token" });
		return refuse(401, "invalid_request", ctx.intl.t("agent.refused.missing"), {
			"WWW-Authenticate": CHALLENGE,
		});
	}

	let credential = await readAgentToken(raw);

	if (credential === null) {
		ctx.log.warn("mcp.refused", { reason: "bad-signature" });
		return refuse(401, "invalid_token", ctx.intl.t("agent.refused.signature"), {
			"WWW-Authenticate": CHALLENGE,
		});
	}

	let allowed: UserStore.AgentAuthorization = await userStore(credential.subject).authorizeAgent(
		credential.tokenId,
	);

	if (!allowed.ok) {
		ctx.log.warn("mcp.refused", { reason: allowed.reason });
		return refusal(ctx, allowed.reason);
	}

	ctx.set(Agent, {
		subject: credential.subject,
		tokenId: credential.tokenId,
		scope: allowed.scope,
		tier: allowed.tier,
	});

	ctx.log.note("mcp.authorized", {
		tokenId: credential.tokenId,
		scope: allowed.scope,
		tier: allowed.tier,
	});

	return await next();
};

export default requireAgent;
