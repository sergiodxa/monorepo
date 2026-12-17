/**
 * Decides who is calling `/mcp` and for which team. An API key carrying the `mcp` scope acts as
 * its team's owner, capped by its scopes; an access token from the identity provider acts as the
 * person who connected the tool, with their role, capped by the permissions they agreed to.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { AccessToken } from "@sdxc/auth/access-token";
import type { Middleware, RequestContext } from "remix/router";

import { AuthError, AuthErrorCode } from "@sdxc/auth/auth-error";
import { currentLog } from "@sdxc/logger";
import { isFailure, wrap } from "@sdxc/result";
import * as s from "remix/data-schema";

import type { TeamWithRole } from "~/app/models/teams";
import type { SelectTeam } from "~/database/schema";

import requireApiKey from "~/app/http/middleware/require-api-key";
import requireMcpScope from "~/app/http/middleware/require-mcp-scope";
import { permissionCeiling, permissionsIn } from "~/app/policies/permissions";
import { rolesOf, scopeRole } from "~/app/policies/policy";
import { isApiKey } from "~/app/services/api/key";
import { mcpResourceServer } from "~/app/services/mcp/resource-server";
import { encodeId } from "~/app/services/typed-id";

/** Who a request to `/mcp` acts as. */
export interface McpCaller {
	/** The person every row the call creates is attributed to. */
	subjectId: string;
	/** The roles they hold in the team the call acts on. */
	roles: string[];
	/** The ceiling the key's scopes or the token's permissions amount to. */
	within: string[];
	/**
	 * Why the call has no team to act on, worded for the model so it can call again naming one.
	 * A tool call answers it as a failure; listing the tools works without a team.
	 */
	teamProblem: string | null;
}

declare module "@remix-run/fetch-router" {
	interface RequestContext {
		mcpCaller: McpCaller;
	}
}

const BEARER_PATTERN = /^Bearer\s+(.+)$/i;

/** The one member of a `tools/call` body this reads; the MCP handler validates the rest. */
const CALL_WITH_TEAM = s.object({
	params: s.object({ arguments: s.object({ team: s.string() }) }),
});

/** The roles of `McpCaller` from the one that can do the most to the one that can do the least. */
const RANKED_ROLES = ["owner", "admin", "member"];

/**
 * The team a tool call names in its `team` argument, `null` when it names none. Reads a copy of
 * the body, so the MCP handler still gets the whole request.
 */
async function requestedTeam(request: Request): Promise<string | null> {
	let body = await wrap(() => request.clone().json() as Promise<unknown>);
	if (isFailure(body)) return null;

	let parsed = s.parseSafe(CALL_WITH_TEAM, body.data);
	return parsed.success ? parsed.value.params.arguments.team : null;
}

/** Whether a `team` argument names `team`, by its slug or by the id the tools answer with. */
function names(asked: string, team: SelectTeam): boolean {
	return asked === team.slug || asked === encodeId("team", team.id);
}

/** Binds an API key's call: its own team is the only one it reaches. */
async function bindKey(ctx: RequestContext): Promise<void> {
	let team = ctx.apiTeam;
	let asked = await requestedTeam(ctx.request);

	ctx.mcpCaller = {
		subjectId: team.owner_id,
		roles: ["owner"],
		within: ctx.apiKey.scopes.map(scopeRole),
		teamProblem:
			asked === null || names(asked, team)
				? null
				: `This API key only reaches the ${team.slug} team. Leave \`team\` out, or pass "${team.slug}".`,
	};
}

/**
 * Binds a person's call to the team it names, or to their only team. Without either, the caller
 * holds the most any of their teams gives them, so the list still shows what the permissions
 * allow, and the problem stops a call before it runs.
 */
async function bindPerson(
	ctx: RequestContext,
	subjectId: string,
	token: AccessToken,
	memberships: TeamWithRole[],
): Promise<void> {
	let within = permissionCeiling(token.scopes);
	let asked = await requestedTeam(ctx.request);
	let only = memberships.length === 1 ? memberships[0] : undefined;
	let chosen = asked === null ? only : memberships.find(({ team }) => names(asked, team));

	if (chosen) {
		ctx.apiTeam = chosen.team;
		ctx.mcpCaller = {
			subjectId,
			roles: rolesOf(chosen.team, { subject_id: subjectId, role: chosen.role }),
			within,
			teamProblem: null,
		};
		return;
	}

	let held = memberships.flatMap(({ team, role }) =>
		rolesOf(team, { subject_id: subjectId, role }),
	);
	ctx.mcpCaller = {
		subjectId,
		roles:
			memberships.length === 0
				? ["owner"]
				: RANKED_ROLES.filter((role) => held.includes(role)).slice(0, 1),
		within,
		teamProblem: teamProblem(memberships, asked),
	};
}

/** Words why no team was chosen, naming the ones the person has so the model can pick. */
function teamProblem(memberships: TeamWithRole[], asked: string | null): string {
	if (memberships.length === 0) {
		return "This person has no team in Uptime yet. Signing in to Uptime once creates one.";
	}
	let slugs = memberships.map(({ team }) => team.slug).join(", ");
	return asked === null
		? `This person belongs to several teams. Pass \`team\` with one of: ${slugs}.`
		: `This person has no team named "${asked}". Pass \`team\` with one of: ${slugs}.`;
}

/**
 * Authenticates a request to `/mcp`. Without a usable credential it answers 401 with the
 * challenge an AI tool follows to find where a person signs in and which permissions exist.
 */
export const requireMcpCaller: Middleware = async (ctx, next) => {
	let presented = BEARER_PATTERN.exec(ctx.request.headers.get("Authorization") ?? "")?.[1];

	if (presented !== undefined && isApiKey(presented)) {
		return requireApiKey(ctx, async () =>
			requireMcpScope(ctx, async () => {
				await bindKey(ctx);
				return next();
			}),
		) as Promise<Response>;
	}

	let server = mcpResourceServer(ctx.url.origin);

	function unauthorized(error?: "invalid_token"): Response {
		return new Response("Sign in to connect this tool to Uptime", {
			status: 401,
			headers: { "WWW-Authenticate": server.challenge({ error }) },
		});
	}

	if (presented === undefined) return unauthorized();

	let verified = await wrap(() => server.verifyAccessToken(presented));
	if (isFailure(verified)) {
		/**
		 * The provider's keys could not be read, so the token is neither good nor bad: the tool
		 * retries instead of sending the person through sign-in again.
		 */
		if (!AuthError.is(verified.error, AuthErrorCode.InvalidToken)) {
			currentLog()?.warn("mcp.keys_unavailable", { message: verified.error.message });
			return new Response("Sign-in cannot be checked right now", {
				status: 503,
				headers: { "Retry-After": "30" },
			});
		}
		return unauthorized("invalid_token");
	}

	let token = verified.data;
	if (!token.subject) return unauthorized("invalid_token");

	currentLog()?.set({
		user: { id: token.subject },
		agent: { client: token.clientId, permissions: permissionsIn(token.scopes).join(" ") },
	});

	let memberships = await ctx.models.teams.listWithRoleForSubject(token.subject);
	await bindPerson(ctx, token.subject, token, memberships);
	if (ctx.mcpCaller.teamProblem === null) {
		currentLog()?.set({ team: { id: ctx.apiTeam.id } });
	}

	return next();
};

export default requireMcpCaller;
