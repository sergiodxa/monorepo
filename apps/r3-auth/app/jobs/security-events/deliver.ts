/**
 * Sends an app the notice that an account was deleted. The queue tries it a few times within the
 * hour, and the daily run takes over after that until the app confirms it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { createJobHandler } from "@sdxc/jobs";
import { isFailure } from "@sdxc/result";

import jobs from "~/app/jobs";
import { deliverSecurityEvent } from "~/app/services/security-events";

export default createJobHandler(jobs.securityEvents.deliver, async (ctx) => {
	let outcome = await deliverSecurityEvent(ctx.models, ctx.input.eventId);
	if (isFailure(outcome)) {
		ctx.log.note("security_event.refused", { error: outcome.error.message });
		return ctx.retry({ delay: "10 minutes", cause: outcome.error });
	}
	ctx.log.set({ security_event: { outcome: outcome.data } });
});
