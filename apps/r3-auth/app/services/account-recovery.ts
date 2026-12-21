/**
 * Getting back into an account through its backup address. A code sent there starts a wait of
 * three days while the main address is warned, and a second code after it makes the backup the
 * account's address. Two-step sign-in stays on, so the inbox alone never opens more than it did.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { timingSafeEqual } from "@sdxc/crypto";
import { isFailure, unwrap } from "@sdxc/result";

import type { AppContext } from "~/app/initializers/router";
import type { AuthModels } from "~/app/models";
import type { Recovery } from "~/app/models/backup-emails";
import type { SelectSubject } from "~/database/schema";

import emails from "~/app/emails";
import { isRecovering, RECOVERY_WAIT } from "~/app/models/backup-emails";
import { changeEmail } from "~/app/services/email-change";
import { findReservation } from "~/app/services/reserved-address";
import { signOutEverywhere } from "~/app/services/sign-out";
import { recoveryStopToken } from "~/app/services/two-step-keys";
import { ISSUER_HOST } from "~/config/oidc";
import routes from "~/routes/web";

/** The two parts of a stop link, posted back by its button. */
export interface RecoveryStopLink {
	backup: string;
	token: string;
}

/** What proving an address at recovery led to; `none` means it is no account's backup. */
export type RecoveryOutcome =
	| { kind: "none" }
	| { kind: "waiting"; opensAt: number }
	| { kind: "recovered"; address: string };

/** The link that stops a recovery, from the inbox its warning was sent to. */
export async function recoveryStopUrl(recovery: Recovery): Promise<string> {
	let url = new URL(routes.recoverStop.index.href(), ISSUER_HOST);
	url.searchParams.set("backup", recovery.id);
	url.searchParams.set("token", await recoveryStopToken(recovery.id, recovery.opens_at));
	return url.toString();
}

/**
 * Tells the account's address that its backup address changed, so a backup somebody else added
 * never goes unnoticed. `address` is `null` once it has none.
 */
async function notifyBackup(ctx: AppContext, subject: SelectSubject, address: string | null) {
	unwrap(
		await ctx.email.queue(emails.backupEmailChanged, {
			to: subject.email_address,
			props: { address },
		}),
	);
}

/**
 * Gives the signed-in account a backup address its owner just proved. The notice is queued
 * first, so an address is never added without its owner being told.
 *
 * @returns Whether it was stored; `false` when the address belongs to another account.
 */
export async function addBackupEmail(ctx: AppContext, address: string): Promise<boolean> {
	let { models, subject } = ctx;
	let now = Date.now();
	let owner = await models.subjects.findByEmailIgnoringCase(address);
	let reservation = await findReservation(models, address, now);
	let backupOfThis = reservation?.as === "backup" && reservation.subjectId === subject.id;
	if (owner || (reservation && !backupOfThis)) return false;

	await notifyBackup(ctx, subject, address);
	await models.backupEmails.save(subject.id, address, now);
	ctx.log.note("backup_email.added");
	ctx.audit.person("backup_email.added", subject.id);
	return true;
}

/** Takes the signed-in account's backup address away, and any recovery under way with it. */
export async function removeBackupEmail(ctx: AppContext): Promise<void> {
	if (!(await ctx.models.backupEmails.deleteBySubjectId(ctx.subject.id))) return;
	await notifyBackup(ctx, ctx.subject, null);
	ctx.log.note("backup_email.removed");
	ctx.audit.person("backup_email.removed", ctx.subject.id);
}

/**
 * Takes a recovery one step on for whoever just proved an address: starts its wait and warns the
 * main address, answers when it opens, or finishes it. Finishing signs everyone out and leaves
 * the earlier address able to undo it, the same as any other change of address.
 *
 * @param address - An address already passed through `normalizeEmailAddress` and proved by a code.
 */
export async function recoverAccount(ctx: AppContext, address: string): Promise<RecoveryOutcome> {
	let { models } = ctx;
	let now = Date.now();
	let backup = await models.backupEmails.findByAddress(address);
	let subject = backup && (await models.subjects.find(backup.subject_id));
	if (!backup || !subject) return { kind: "none" };
	ctx.log.set({ subject: { id: subject.id } });

	let { recovery, started } = await models.backupEmails.startRecovery(backup, now);
	if (started) {
		let queued = await ctx.email.queue(emails.recoveryRequested, {
			to: subject.email_address,
			props: {
				opensAt: recovery.opens_at,
				url: await recoveryStopUrl(recovery),
				reminder: false,
			},
		});
		if (isFailure(queued)) {
			await models.backupEmails.stopRecovery(recovery);
			throw queued.error;
		}
		ctx.log.note("recovery.requested");
		ctx.audit.person("recovery.requested", subject.id);
	}
	if (recovery.opens_at > now) return { kind: "waiting", opensAt: recovery.opens_at };

	let outcome = await changeEmail(ctx, {
		subject,
		address,
		provedAt: recovery.opens_at - RECOVERY_WAIT,
	});
	if (outcome.kind === "taken") return { kind: "none" };
	let revoked = await signOutEverywhere(models, subject.id);

	ctx.log.set({ sessions: { revoked } });
	ctx.log.note("recovery.completed");
	ctx.audit.person("recovery.completed", subject.id);
	return { kind: "recovered", address };
}

/** The recovery a stop link names, or `null` when the link is wrong or it is over. */
export async function findStoppableRecovery(
	models: AuthModels,
	link: RecoveryStopLink,
): Promise<Recovery | null> {
	let row = await models.backupEmails.find(link.backup);
	if (!row || !isRecovering(row, Date.now())) return null;
	let token = await recoveryStopToken(row.id, row.opens_at);
	return timingSafeEqual(token, link.token) ? row : null;
}
