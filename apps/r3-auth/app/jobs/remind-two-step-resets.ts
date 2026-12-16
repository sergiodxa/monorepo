/**
 * The daily reminder of every two-step reset still waiting, with the link that stops it, so
 * its owner has more than one chance to notice. It also forgets resets nobody finished.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { createJobHandler } from "@sdxc/jobs";
import { isFailure } from "@sdxc/result";

import emails from "~/app/emails";
import jobs from "~/app/jobs";
import { TWO_STEP_RESET_WAIT } from "~/app/models/two-step-resets";
import { resetCancelUrl } from "~/app/services/two-step-reset";

/** Below this age a reset's first warning is recent enough to skip today's reminder. */
const FRESH_WARNING = 12 * 60 * 60 * 1000;

/** Mails each owner once, keeping one refused delivery from stopping the rest. */
export default createJobHandler(jobs.remindTwoStepResets, async (ctx) => {
	let now = Date.now();
	let forgotten = await ctx.models.twoStepResets.deleteClosed(now);
	let reminded = 0;

	for (let reset of await ctx.models.twoStepResets.waiting(now)) {
		let requestedAt = reset.opens_at - TWO_STEP_RESET_WAIT;
		if (!reset.subject || now - requestedAt < FRESH_WARNING) continue;

		let queued = await ctx.email.queue(emails.twoStepResetRequested, {
			to: reset.subject.email_address,
			props: { opensAt: reset.opens_at, url: await resetCancelUrl(reset.id), reminder: true },
		});
		if (isFailure(queued)) {
			ctx.log.warn("two_step.reminder_not_queued", {
				subject_id: reset.subject_id,
				error: queued.error.message,
			});
			continue;
		}
		reminded += 1;
	}

	ctx.log.set({ two_step_resets: { reminded, forgotten } });
});
