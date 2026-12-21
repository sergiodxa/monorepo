/**
 * The daily run that erases every account whose wait is over, and sends again the notices no app
 * has confirmed. An account that fails stays due, so the next run takes it up.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { createJobHandler } from "@sdxc/jobs";
import { isFailure, wrap } from "@sdxc/result";

import emails from "~/app/emails";
import jobs from "~/app/jobs";
import { eraseAccount } from "~/app/services/account-deletion";
import { saveAuditEvent } from "~/app/services/save-audit-event";
import { queueSecurityEvents } from "~/app/services/security-events";

/** Erases one account at a time, keeping one failure from stopping the rest, and looks at each
 * again first, since its person may have just kept it. */
export default createJobHandler(jobs.accounts.erase, async (ctx) => {
	let now = Date.now();
	let waiting = await ctx.models.securityEvents.query().all();
	let unconfirmed = await ctx.models.securityEvents.takeOver(now);
	for (let { client_id, attempts } of unconfirmed) {
		ctx.log.warn("security_event.given_up", { client_id, attempts });
	}

	let erased = 0;
	for (let due of await ctx.models.subjects.dueForDeletion(now)) {
		let subject = await ctx.models.subjects.find(due.id);
		if (!subject || subject.deletes_at === null) continue;

		let outcome = await wrap(async () => await eraseAccount(ctx, subject.id));
		if (isFailure(outcome)) {
			ctx.log.warn("account.not_erased", {
				subject_id: subject.id,
				error: outcome.error.message,
			});
			continue;
		}
		erased += 1;
		await saveAuditEvent(ctx, {
			action: "account.deleted",
			actorType: "system",
			subjectId: subject.id,
		});

		let queued = await ctx.email.queue(emails.accountDeleted, {
			to: subject.email_address,
			props: {},
		});
		if (isFailure(queued)) {
			ctx.log.warn("account.deleted_notice_not_queued", { error: queued.error.message });
		}
	}

	let over = new Set(unconfirmed.map(({ id }) => id));
	let again = waiting.flatMap(({ id }) => (over.has(id) ? [] : [id]));
	await queueSecurityEvents(ctx, again);

	ctx.log.set({ accounts: { erased }, security_events: { sent_again: again.length } });
});
