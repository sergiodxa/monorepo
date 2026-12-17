/**
 * What an AI tool may be given in an app: the permissions that app listed, or the two general ones
 * when it listed none. Every question, token and renewal reads them here, so a permission removed
 * from an app is gone from the next token.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { AppContext } from "~/app/initializers/router";
import type { AuthModels } from "~/app/models";
import type { SelectClient } from "~/database/schema";

import { DEFAULT_AGENT_SCOPES } from "~/config/agents";

/** One permission, in the words the person reads. */
export interface AgentScope {
	/** What the app reads in the token. */
	name: string;
	label: string;
	description: string | null;
	/** Given only when the person ticks it. */
	makesChanges: boolean;
}

/** The permissions an app offers, worded for the person. */
export async function offeredScopes(
	ctx: AppContext,
	app: Pick<SelectClient, "id" | "name">,
): Promise<AgentScope[]> {
	let t = ctx.intl.t;
	let listed = await ctx.models.clientScopes.listByClient(app.id);
	if (listed.length > 0) {
		return listed.map((scope) => ({
			name: scope.name,
			label: scope.label,
			description: scope.description,
			makesChanges: scope.makes_changes === "true",
		}));
	}

	return [
		{
			name: DEFAULT_AGENT_SCOPES.view,
			label: t("agentRequest.scopes.view", { app: app.name }),
			description: null,
			makesChanges: false,
		},
		{
			name: DEFAULT_AGENT_SCOPES.change,
			label: t("agentRequest.scopes.change.label"),
			description: t("agentRequest.scopes.change.help", { app: app.name }),
			makesChanges: true,
		},
	];
}

/**
 * The permissions to ask the person about: the ones the tool named that the app offers. A tool that
 * names none of them is asking for access in general, which is everything that changes nothing.
 */
export function askedScopes(offered: AgentScope[], requested: string[]): AgentScope[] {
	let named = offered.filter((scope) => requested.includes(scope.name));
	if (named.length > 0) return named;
	let harmless = offered.filter((scope) => !scope.makesChanges);
	return harmless.length > 0 ? harmless : offered;
}

/** What is left of a connection's permissions now, after any the app stopped offering. */
export async function currentScope(
	models: AuthModels,
	clientId: string,
	scope: string,
): Promise<string> {
	let listed = (await models.clientScopes.listByClient(clientId)).map(({ name }) => name);
	let offered = listed.length > 0 ? listed : Object.values(DEFAULT_AGENT_SCOPES);
	return scope
		.split(" ")
		.filter((name) => offered.includes(name))
		.join(" ");
}
