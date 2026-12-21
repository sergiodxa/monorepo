/**
 * Moving an account to another address. A code mailed to the new address makes the change, and
 * the old one, when its owner had proved it, gets a link that undoes it for seven days: whoever
 * reads that inbox was the owner before, so their word outranks any later one.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { timingSafeEqual } from "@sdxc/crypto";
import { isFailure, unwrap, wrap } from "@sdxc/result";
import { gte } from "remix/data-table";

import type { AppContext } from "~/app/initializers/router";
import type { AuthModels } from "~/app/models";
import type { SelectBackupEmail, SelectEmailChange, SelectSubject } from "~/database/schema";

import emails from "~/app/emails";
import Customer from "~/app/services/customer";
import { signOutEverywhere } from "~/app/services/sign-out";
import { removeTwoStep } from "~/app/services/two-step";
import { emailUndoToken } from "~/app/services/two-step-keys";
import { ISSUER_HOST } from "~/config/oidc";
import routes from "~/routes/web";

/** The two parts of an undo link, posted back by its button. */
export interface EmailUndoLink {
	change: string;
	token: string;
}

/** How a change ended; `taken` means another account has the address, or can still get it back. */
export type EmailChangeOutcome = { kind: "changed"; warned: boolean } | { kind: "taken" };

/** Whose address changes, to what, and since when whoever changes it was in. */
export interface EmailChangeRequest {
	subject: SelectSubject;
	/** An address already passed through `normalizeEmailAddress` and proved by a code. */
	address: string;
	/** When they signed in, or asked to get back in; an undo removes every way in added since. */
	provedAt: number;
}

/** The link that brings an earlier address back, from the inbox it was sent to. */
async function undoUrl(changeId: string): Promise<string> {
	let url = new URL(routes.emailUndo.index.href(), ISSUER_HOST);
	url.searchParams.set("change", changeId);
	url.searchParams.set("token", await emailUndoToken(changeId));
	return url.toString();
}

/** Stores an account's address as proved, answering whether another account had it first. */
async function storeAddress(models: AuthModels, subjectId: string, address: string) {
	let stored = await wrap(async () =>
		unwrap(
			await models.subjects.update(subjectId, {
				email_address: address,
				email_verified_at: Date.now(),
			}),
		),
	);
	if (!isFailure(stored)) return true;
	if (await models.subjects.findByEmailIgnoringCase(address)) return false;
	throw stored.error;
}

/** Moves what the account pays for to its address. An outage leaves the old one on its invoices. */
async function updateCustomer(ctx: AppContext, subjectId: string, previous: string) {
	let subject = await ctx.models.subjects.find(subjectId);
	if (!subject) return;
	let updated = await Customer.changeEmail(ctx.billing, subject, previous);
	if (isFailure(updated)) {
		ctx.log.warn("email_change.customer_not_updated", {
			subject_id: subjectId,
			code: updated.error.code,
			provider_code: updated.error.providerCode,
		});
	}
}

/** Finishes a change: the address is no longer its account's backup, and invoices go to it. */
async function settle(
	ctx: AppContext,
	subjectId: string,
	previous: string,
	backup: SelectBackupEmail | null,
): Promise<void> {
	if (backup) await ctx.models.backupEmails.deleteBySubjectId(subjectId);
	await updateCustomer(ctx, subjectId, previous);
}

/**
 * Moves an account to an address its owner just proved. The warning is queued before this
 * answers, and a warning that cannot be queued takes the change back: without it the owner of
 * the old address would have no way to know. An address that was its backup stops being one.
 */
export async function changeEmail(
	ctx: AppContext,
	{ subject, address, provedAt }: EmailChangeRequest,
): Promise<EmailChangeOutcome> {
	let { models } = ctx;
	let now = Date.now();
	let previous = subject.email_address;

	let holding = await models.emailChanges.findHolding(address, now);
	if (holding && holding.subject_id !== subject.id) return { kind: "taken" };
	let owner = await models.subjects.findByEmailIgnoringCase(address);
	if (owner && owner.id !== subject.id) return { kind: "taken" };
	let backup = await models.backupEmails.findByAddress(address);
	if (backup && backup.subject_id !== subject.id) return { kind: "taken" };

	if (holding) {
		if (!(await storeAddress(models, subject.id, address))) return { kind: "taken" };
		await models.emailChanges.forgetFrom(holding);
		await settle(ctx, subject.id, previous, backup);
		return { kind: "changed", warned: false };
	}

	if (subject.email_verified_at === null) {
		if (!(await storeAddress(models, subject.id, address))) return { kind: "taken" };
		await settle(ctx, subject.id, previous, backup);
		return { kind: "changed", warned: false };
	}

	let change = unwrap(await models.emailChanges.record(subject.id, previous, provedAt, now));
	if (!(await storeAddress(models, subject.id, address))) {
		await models.emailChanges.delete(change.id);
		return { kind: "taken" };
	}

	let queued = await ctx.email.queue(emails.emailChanged, {
		to: previous,
		props: { url: await undoUrl(change.id), undoUntil: change.undo_until },
	});
	if (isFailure(queued)) {
		await storeAddress(models, subject.id, previous);
		await models.emailChanges.delete(change.id);
		throw queued.error;
	}

	await settle(ctx, subject.id, previous, backup);
	return { kind: "changed", warned: true };
}

/** The change an undo link names, or `null` when the link is wrong or its time is over. */
export async function findUndoableChange(
	models: AuthModels,
	link: EmailUndoLink,
): Promise<SelectEmailChange | null> {
	if (!timingSafeEqual(await emailUndoToken(link.change), link.token)) return null;
	let change = await models.emailChanges.find(link.change);
	return change && change.undo_until > Date.now() ? change : null;
}

/**
 * Removes every way in added since a moment, so whoever added them is out for good. The password
 * goes too when it was set since then; its owner signs in with a code and can create another.
 */
async function removeWaysInSince(models: AuthModels, subjectId: string, since: number) {
	let added = { subject_id: subjectId };
	await models.passkeys.query().where(added).where(gte("created_at", since)).delete();
	await models.connections.query().where(added).where(gte("created_at", since)).delete();
	await models.credentials.query().where(added).where(gte("updated_at", since)).delete();

	let authenticator = await models.authenticators.findBySubject(subjectId);
	if (authenticator && authenticator.created_at >= since) await removeTwoStep(models, subjectId);
	await models.twoStepResets.removeBySubject(subjectId);
	await models.backupEmails.query().where(added).where(gte("verified_at", since)).delete();
}

/**
 * Brings an earlier address back, and puts out whoever changed it: every session ends, and every
 * way in added since they signed in goes. An account they asked to delete is kept. The change is
 * forgotten last, so a failure on the way leaves the link working.
 */
export async function undoEmailChange(ctx: AppContext, change: SelectEmailChange): Promise<void> {
	let { models } = ctx;
	let subjectId = change.subject_id;
	let replaced = await models.subjects.find(subjectId);

	if (!(await storeAddress(models, subjectId, change.previous_address))) {
		throw new Error("The address an undo brings back belongs to another account");
	}
	await removeWaysInSince(models, subjectId, change.proved_at);
	await models.subjects.setDeletion(subjectId, null);
	let revoked = await signOutEverywhere(models, subjectId);
	await models.emailChanges.forgetFrom(change);
	if (replaced) await updateCustomer(ctx, subjectId, replaced.email_address);

	ctx.log.set({ subject: { id: subjectId }, sessions: { revoked } });
	ctx.log.note("email_change.undone");
	ctx.audit.person("email.change_undone", subjectId);
}
