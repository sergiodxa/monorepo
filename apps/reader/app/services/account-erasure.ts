/**
 * Erasing everything the app holds about a person whose account is gone. Every step finds only
 * what is left, so a run that failed halfway is repeated from the top, by its job and then by the
 * daily sweep. The sidebar's cached copies expire by themselves within minutes.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { BillingError, Subscription } from "@sdxc/billing";
import type { Result } from "@sdxc/result";

import { currentLog } from "@sdxc/logger";
import { isFailure, success, wrap } from "@sdxc/result";

import { polar } from "~/app/initializers/billing";
import {
	findAccountDeletion,
	forgetBilling,
	forgetSupportVisits,
	markAccountErased,
	pendingAccountDeletions,
	settleAccountDeletion,
} from "~/app/models/registry";
import { userStore } from "~/app/models/user-store";

/** The states in which a subscription can still charge somebody. */
const CHARGING: Subscription["status"][] = ["active", "trialing", "past_due"];

/** Subscriptions read per page, which is far more than one person holds. */
const SUBSCRIPTIONS_PER_PAGE = 100;

/**
 * How long after an erasure the sweep repeats it and forgets the person. The payment platform
 * announces the cancellation within it, and what it announces is recorded with their name.
 */
const SETTLE_MS = 60 * 60 * 1000;

/**
 * Erases one person if their deletion is still owed. The subscription ends before anything is
 * deleted, while the app still knows whom to cancel it for, and a failure there stops the run.
 *
 * @param subject - The deleted person, as the identity provider named them
 * @throws When a step fails, leaving the deletion owed
 */
export async function eraseAccount(subject: string): Promise<void> {
	let deletion = await findAccountDeletion(subject);
	if (deletion === null) return;

	let cancelled = await cancelSubscriptions(subject);
	if (isFailure(cancelled)) throw cancelled.error;

	await forgetSupportVisits(subject);
	await userStore(subject).erase();
	await forgetBilling(subject);

	let now = Date.now();
	if (deletion.erased_at === null) await markAccountErased(subject, now);
	else if (now - deletion.erased_at >= SETTLE_MS) await settleAccountDeletion(subject);

	currentLog()?.note("account.erased", { subscriptions: cancelled.data });
}

/**
 * Erases every deleted account on record: the ones whose job gave up, and the ones erased
 * before, once more. One person's failure leaves the others' erasure running.
 *
 * @returns How many accounts were gone through, and how many are still owed
 */
export async function eraseDeletedAccounts(): Promise<{ accounts: number; failed: number }> {
	let deletions = await pendingAccountDeletions();
	let failed = 0;

	for (let deletion of deletions) {
		let erased = await wrap(() => eraseAccount(deletion.subject));
		if (!isFailure(erased)) continue;

		failed += 1;
		currentLog()?.warn("account.erase_failed", { message: erased.error.message });
	}

	return { accounts: deletions.length, failed };
}

/**
 * Ends every subscription of this app's the person could still be charged for, at once, and
 * answers how many. The platform is asked by their subject, so one it never announced ends too.
 */
async function cancelSubscriptions(subject: string): Promise<Result<number, BillingError>> {
	let charging: Subscription[] = [];
	let cursor: string | undefined;

	do {
		let page = await polar.subscriptions.list({
			customer: { externalId: subject },
			status: CHARGING,
			limit: SUBSCRIPTIONS_PER_PAGE,
			cursor,
		});
		if (isFailure(page) && page.error.code === "not_found") break;
		if (isFailure(page)) return page;

		charging.push(...page.data.items);
		cursor = page.data.cursor ?? undefined;
	} while (cursor !== undefined);

	for (let subscription of charging) {
		let ended = await polar.subscriptions.cancel(subscription.id);
		if (isFailure(ended)) return ended;
	}

	return success(charging.length);
}
