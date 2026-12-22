/**
 * `clients create`: registers an app that will sign people in with this server, and prints the ID
 * and the secret it needs. The secret is printed this once. Running it twice with the same
 * address is refused, since an address belongs to one app.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { createCommand, success } from "@sdxc/cli";
import { currentLog } from "@sdxc/logger";
import { failure, isFailure } from "@sdxc/result";
import { generateUUID } from "@sdxc/uuid/v7";

import commandset from "~/app/commands";
import { commandModels } from "~/app/initializers/remote-database";
import { saveAuditEvent } from "~/app/services/save-audit-event";

export default createCommand(commandset.clients.create, async (ctx) => {
	let { name, description, website, redirectUri, logoutUri, requireTwoStep, remote, json } =
		ctx.flags;
	let [mainRedirect, ...otherRedirects] = redirectUri;
	if (!mainRedirect) return failure(new Error("Give at least one --redirect-uri."));

	/** An app named no page for signed-out people gets its own front page. */
	let [mainLogout = `${new URL(mainRedirect).origin}/`, ...otherLogouts] = logoutUri;

	let models = commandModels(ctx, remote);
	let taken = await models.clients.takenRedirectUris(redirectUri);
	if (taken.length > 0) {
		return failure(new Error(`Another app already uses ${taken.join(", ")}.`));
	}

	let created = await models.clients.create({
		id: generateUUID(),
		name,
		description: description ?? null,
		website_url: website ?? null,
		redirect_uri: mainRedirect,
		additional_redirect_uris: otherRedirects,
		logout_uri: mainLogout,
		additional_logout_uris: otherLogouts,
		second_factor_required: requireTwoStep ? "true" : "false",
	});
	if (isFailure(created)) return created;

	let { id, secret } = created.data;
	await saveAuditEvent(
		{ models, log: currentLog() },
		{ action: "client.created", actorType: "command", clientId: id },
	);
	if (json) {
		ctx.stdout(`${JSON.stringify({ clientId: id, clientSecret: secret })}\n`);
		return success();
	}

	ctx.stdout(`Registered ${name} in ${remote ? "production" : "the local database"}.\n\n`);
	ctx.stdout(`Client ID      ${id}\nClient secret  ${secret}\n`);
	ctx.stderr("\nCopy the secret now. It is not shown again.\n");
	return success();
});
