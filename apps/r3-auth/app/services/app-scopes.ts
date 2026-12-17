/**
 * What someone acting for a person may be given in an app: the permissions that app listed, or the
 * two general ones when it listed none. AI tools and support visits both read them here, so a
 * permission removed from an app is gone from the next token of either.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { AppContext } from "~/app/initializers/router";
import type { AuthModels } from "~/app/models";
import type { SelectClient } from "~/database/schema";

import { DEFAULT_APP_SCOPES } from "~/config/app-scopes";

/** One permission, in the words the person reads. */
export interface AppScope {
	/** What the app reads in the token. */
	name: string;
	label: string;
	description: string | null;
	/** Asked for on its own, and never given without a tick. */
	makesChanges: boolean;
}

/** The permissions an app offers, worded for the person. */
export async function offeredScopes(
	ctx: AppContext,
	app: Pick<SelectClient, "id" | "name">,
): Promise<AppScope[]> {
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
			name: DEFAULT_APP_SCOPES.view,
			label: t("appScopes.view", { app: app.name }),
			description: null,
			makesChanges: false,
		},
		{
			name: DEFAULT_APP_SCOPES.change,
			label: t("appScopes.change.label"),
			description: t("appScopes.change.help", { app: app.name }),
			makesChanges: true,
		},
	];
}

/** The permissions each of these apps offers, by client id; an app named twice is read once. */
export async function offeredByApp(
	ctx: AppContext,
	apps: (Pick<SelectClient, "id" | "name"> | null)[],
): Promise<Map<string, AppScope[]>> {
	let offered = new Map<string, AppScope[]>();
	for (let app of apps) {
		if (app && !offered.has(app.id)) offered.set(app.id, await offeredScopes(ctx, app));
	}
	return offered;
}

/** The words of the permissions a space-separated scope holds, leaving out any not offered now. */
export function scopeLabels(offered: AppScope[], scope: string): string[] {
	let given = scope.split(" ");
	return offered.filter(({ name }) => given.includes(name)).map(({ label }) => label);
}

/**
 * The permissions to ask the person about: the ones the tool named that the app offers. A tool that
 * names none of them is asking for access in general, which is everything that changes nothing.
 */
export function askedScopes(offered: AppScope[], requested: string[]): AppScope[] {
	let named = offered.filter((scope) => requested.includes(scope.name));
	if (named.length > 0) return named;
	let harmless = offered.filter((scope) => !scope.makesChanges);
	return harmless.length > 0 ? harmless : offered;
}

/** What is left of a given scope now, after any permission the app stopped offering. */
export async function currentScope(
	models: AuthModels,
	clientId: string,
	scope: string,
): Promise<string> {
	let listed = (await models.clientScopes.listByClient(clientId)).map(({ name }) => name);
	let offered = listed.length > 0 ? listed : Object.values(DEFAULT_APP_SCOPES);
	return scope
		.split(" ")
		.filter((name) => offered.includes(name))
		.join(" ");
}
