/**
 * Deleting an account: asking for it, which signs the person out everywhere and starts a wait
 * they can stop by signing in, and erasing it once the wait is over or when an administrator
 * does it at once.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Log } from "@sdxc/logger";

import { toMs } from "@sdxc/duration";
import { isFailure } from "@sdxc/result";

import type { AppContext } from "~/app/initializers/router";
import type { AuthModels } from "~/app/models";

import emails from "~/app/emails";
import { deleteAvatar, deleteWaitingAvatars } from "~/app/models/avatars";
import { forgetPicture } from "~/app/services/image-cache";
import { queueSecurityEvents, securityEventsAddress } from "~/app/services/security-events";
import { signOutEverywhere } from "~/app/services/sign-out";
import { AUTH_SERVER_CLIENT_ID, ISSUER_HOST } from "~/config/oidc";
import routes from "~/routes/web";

/** How long a person has to keep an account they asked to delete. */
export const DELETION_WAIT = toMs("7 days");

/** What erasing an account needs, which a request and a job both have. */
interface EraseContext {
	models: AuthModels;
	log: Log;
}

/**
 * Starts the wait for the signed-in account and signs it out everywhere, this browser included.
 * The email goes first: without it, someone whose account another person deleted would not know.
 *
 * @returns When the wait is over.
 */
export async function requestDeletion(ctx: AppContext): Promise<number> {
	let { models, subject } = ctx;
	let deletesAt = Date.now() + DELETION_WAIT;

	let queued = await ctx.email.queue(emails.deletionRequested, {
		to: subject.email_address,
		props: {
			until: deletesAt,
			url: new URL(routes.account.profile.href(), ISSUER_HOST).toString(),
		},
	});
	if (isFailure(queued)) throw queued.error;

	await models.subjects.setDeletion(subject.id, deletesAt);
	await models.supportRequests.endBySubjectId(subject.id, Date.now());
	let revoked = await signOutEverywhere(models, subject.id);

	ctx.log.set({ sessions: { revoked } });
	ctx.log.note("account.deletion_requested");
	ctx.audit.person("account.deletion_requested", subject.id);
	return deletesAt;
}

/**
 * Erases an account and everything kept about it, then tells its apps. Their notices are stored
 * before anything goes, since the apps to tell are read from what is about to be deleted.
 */
export async function eraseAccount(ctx: EraseContext, subjectId: string): Promise<void> {
	let { models } = ctx;
	let grants = await models.grants.findBySubjectId(subjectId);
	let told = grants.flatMap(({ client }) =>
		client && client.id !== AUTH_SERVER_CLIENT_ID && securityEventsAddress(client)
			? [client.id]
			: [],
	);
	let eventIds = await models.securityEvents.recordFor(subjectId, told);

	await signOutEverywhere(models, subjectId);
	await models.grants.deleteBySubjectId(subjectId);
	await Promise.all([deleteAvatar(subjectId), deleteWaitingAvatars(subjectId)]);
	await models.auditEvents.forget(subjectId);
	await models.subjects.delete(subjectId);
	await forgetPicture(subjectId);

	await queueSecurityEvents(ctx, eventIds);
}
