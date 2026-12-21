/**
 * Checks one uploaded picture that only its owner sees so far. A service that cannot answer is
 * asked again a few times within minutes, and after that by the daily run.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { createJobHandler } from "@sdxc/jobs";
import { isFailure } from "@sdxc/result";

import jobs from "~/app/jobs";
import { checkWaitingPicture } from "~/app/services/profile-picture";
import { saveAuditEvent } from "~/app/services/save-audit-event";

export default createJobHandler(jobs.avatars.check, async (ctx) => {
	let { subjectId, uploadedAt } = ctx.input;
	ctx.log.set({ job: { name: "avatars.check" }, subject: { id: subjectId } });

	let outcome = await checkWaitingPicture(ctx, subjectId, uploadedAt);
	if (isFailure(outcome)) return ctx.retry({ delay: "5 minutes", cause: outcome.error });
	ctx.log.set({ avatar: { check: outcome.data } });
	if (outcome.data === "refused") {
		await saveAuditEvent(ctx, { action: "picture.refused", actorType: "system", subjectId });
	}
});
