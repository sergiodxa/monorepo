/**
 * The daily reminder of every account recovery still waiting, with the link that stops it, so
 * the account's owner has more than one chance to notice.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { toMs } from "@sdxc/duration";
import { createJobHandler } from "@sdxc/jobs";
import { isFailure } from "@sdxc/result";

import emails from "~/app/emails";
import jobs from "~/app/jobs";
import { RECOVERY_WAIT } from "~/app/models/backup-emails";
import { recoveryStopUrl } from "~/app/services/account-recovery";

/** Below this age a recovery's first warning is recent enough to skip today's reminder. */
const FRESH_WARNING = toMs("12 hours");

/** Mails each owner once, keeping one refused delivery from stopping the rest. */
export default createJobHandler(jobs.remindRecoveries, async (ctx) => {
	let now = Date.now();
	let reminded = 0;

	for (let recovery of await ctx.models.backupEmails.waiting(now)) {
		let requestedAt = recovery.opens_at - RECOVERY_WAIT;
		if (!recovery.subject || now - requestedAt < FRESH_WARNING) continue;

		let queued = await ctx.email.queue(emails.recoveryRequested, {
			to: recovery.subject.email_address,
			props: {
				opensAt: recovery.opens_at,
				url: await recoveryStopUrl(recovery),
				reminder: true,
			},
		});
		if (isFailure(queued)) {
			ctx.log.warn("recovery.reminder_not_queued", {
				subject_id: recovery.subject_id,
				error: queued.error.message,
			});
			continue;
		}
		reminded += 1;
	}

	ctx.log.set({ recoveries: { reminded } });
});
