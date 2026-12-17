/**
 * Daily sweep over the account-deletion queue: cancels billing, deletes the data, mails
 * the confirmation, and only then removes the request row, which is itself the retry.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { ManagementClient } from "@sdxc/auth/management-client";
import type { CurrentJobContext } from "@sdxc/jobs";
import type { Mailer } from "@sdxc/mail";
import type { Result } from "@sdxc/result";

import { createJobHandler } from "@sdxc/jobs";
import { isFailure, success } from "@sdxc/result";

import type { HandedOverTeam } from "~/app/services/account-erasure";
import type { SelectAccountDeletion } from "~/database/schema";

import emails from "~/app/emails";
import { polar } from "~/app/initializers/billing";
import jobs from "~/app/jobs";
import { eraseAccount } from "~/app/services/account-erasure";
import { recordCost } from "~/app/services/cost";
import { resolveSubjects } from "~/app/services/subjects";
import { APP_ORIGIN } from "~/config/origin";
import routes from "~/routes/web";

export default createJobHandler(jobs.deleteAccounts, async (ctx) => {
	let pending = await ctx.models.accountDeletions.listPending();

	let deleted = 0;
	let errorCount = 0;

	/**
	 * Runs each row to completion before starting the next, since D1 has no interactive
	 * transactions and an overlapping cascade over the same rows would corrupt partial state.
	 * The queue is typically empty, so there is little concurrency to gain in the first place.
	 */
	for (let request of pending) {
		try {
			if (await erase(ctx, ctx.email, ctx.admin, request)) deleted++;
			else errorCount++;
		} catch (error) {
			errorCount++;
			ctx.log.warn("accounts.request_failed", {
				"subject.id": request.subject_id,
				error: error instanceof Error ? error.message : String(error),
			});
		}
	}

	ctx.log.set({ accounts: { total: pending.length, deleted, failed: errorCount } });
});

/**
 * Erases one queued account: billing, then data, then the confirmation, then the request.
 *
 * @returns Whether the account is now fully done with — which is the same question as whether the queued row was removed, and therefore whether tomorrow tries again.
 */
async function erase(
	ctx: CurrentJobContext,
	mailer: Mailer,
	admin: ManagementClient,
	request: SelectAccountDeletion,
): Promise<boolean> {
	let erased = await eraseAccount(ctx.models, polar, request.subject_id, request.email);

	if (isFailure(erased)) {
		/**
		 * Almost always a billing failure, which is the case the ordering exists for: the row
		 * stays, nothing was deleted, and the person is still billed for an account that
		 * still works.
		 */
		ctx.log.warn("accounts.erasure_failed", {
			"subject.id": request.subject_id,
			error: erased.error.message,
		});
		return false;
	}

	/**
	 * Runs before the account holder's own confirmation, since only this run knows which teams
	 * changed hands. Its own `try` isolates the deletion request.
	 */
	try {
		await notifyNewOwners(ctx, mailer, admin, erased.data.handedOverTeams);
	} catch (error) {
		ctx.log.warn("accounts.notify_new_owners_failed", {
			"subject.id": request.subject_id,
			error: error instanceof Error ? error.message : String(error),
		});
	}

	let sent = await confirm(mailer, request.email);

	if (isFailure(sent)) {
		/**
		 * The data is gone but the confirmation is not out, so the row stays and tomorrow's
		 * run mails it. That re-run matches nothing left to delete, making a second pass over
		 * this row safe.
		 */
		ctx.log.warn("accounts.email_failed", {
			"subject.id": request.subject_id,
			error: sent.error.message,
		});
		return false;
	}

	/** Last, and only now: this row is the last thing that held the address. */
	await ctx.models.accountDeletions.remove(request.subject_id);

	ctx.log.note("accounts.deleted", {
		"subject.id": request.subject_id,
		teams_deleted: erased.data.teamsDeleted,
		teams_handed_over: erased.data.handedOverTeams.length,
		memberships_removed: erased.data.membershipsRemoved,
		subscriptions_revoked: erased.data.subscriptionsRevoked,
	});

	return true;
}

/**
 * Mails the account holder that everything is gone, when the request came with an address. The
 * identity provider confirms the deletions it announces, so those need no second message.
 */
async function confirm(mailer: Mailer, email: string | null): Promise<Result<null, Error>> {
	if (email === null) return success(null);
	/** Counted before the send, because a rejected send is still a billed one. */
	recordCost("emailSent");
	let sent = await mailer.send(emails.accountDeleted, { to: email, props: {} });
	return isFailure(sent) ? sent : success(null);
}

/**
 * Mails each new owner that a team is now theirs, in their own language where they set one.
 * An unresolvable subject is skipped and a refused send only logged, since the team has
 * already changed hands either way.
 */
async function notifyNewOwners(
	ctx: CurrentJobContext,
	mailer: Mailer,
	admin: ManagementClient,
	teams: HandedOverTeam[],
): Promise<void> {
	if (teams.length === 0) return;

	let subjectIds = teams.map((team) => team.newOwnerId);
	let [profiles, preferences] = await Promise.all([
		resolveSubjects(admin, subjectIds),
		ctx.models.userPreferences.findBySubjectIds(subjectIds),
	]);

	let notified = 0;

	for (let team of teams) {
		let profile = profiles.get(team.newOwnerId);
		if (!profile) {
			ctx.log.warn("accounts.new_owner_profile_missing", { "subject.id": team.newOwnerId });
			continue;
		}

		let path = team.subscribed
			? routes.app.team.dashboard.index.href({ team: team.slug })
			: routes.app.team.checkout.href({ team: team.slug });

		/** Counted before the send, because a rejected send is still a billed one. */
		recordCost("emailSent");
		let sent = await mailer.send(emails.teams.handedOver, {
			to: profile.emailAddress,
			locale: preferences.get(team.newOwnerId)?.preferred_language ?? undefined,
			props: { team: team.name, subscribed: team.subscribed, url: `${APP_ORIGIN}${path}` },
		});

		if (isFailure(sent)) {
			ctx.log.warn("accounts.new_owner_email_failed", {
				"subject.id": team.newOwnerId,
				error: sent.error.message,
			});
			continue;
		}

		notified++;
	}

	ctx.log.note("accounts.new_owners_notified", { teams: teams.length, notified });
}
