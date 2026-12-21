/**
 * `admins grant <email>`: lets somebody who already has an account open the admin area. It is how
 * the first admin is made; later ones can also be made on a person's page there. Safe to run
 * twice: an admin stays one.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { createCommand, success } from "@sdxc/cli";
import { currentLog } from "@sdxc/logger";
import { failure, isFailure } from "@sdxc/result";

import commandset from "~/app/commands";
import { commandModels } from "~/app/initializers/remote-database";
import { saveAuditEvent } from "~/app/services/save-audit-event";

/** Where the account was looked for, named in the answer so nobody mistakes one for the other. */
const PLACES = { local: "the local database", remote: "production" };

export default createCommand(commandset.admins.grant, async (ctx) => {
	let models = commandModels(ctx, ctx.flags.remote);
	let place = ctx.flags.remote ? PLACES.remote : PLACES.local;

	let subject = await models.subjects.findByEmailIgnoringCase(ctx.arguments.email);
	if (!subject) {
		return failure(
			new Error(
				`Nobody in ${place} uses ${ctx.arguments.email}. Ask them to sign in once, then run this again.`,
			),
		);
	}

	if (subject.role === "admin") {
		ctx.stdout(`${subject.email_address} is already an admin in ${place}.\n`);
		return success();
	}

	let updated = await models.subjects.update(subject.id, { role: "admin" });
	if (isFailure(updated)) return updated;
	await saveAuditEvent(
		{ models, log: currentLog() },
		{
			action: "role.changed",
			actorType: "command",
			subjectId: subject.id,
			details: { role: "admin" },
		},
	);

	ctx.stdout(`${subject.email_address} is now an admin in ${place}.\n`);
	return success();
});
