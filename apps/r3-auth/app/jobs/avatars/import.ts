/**
 * Copies a new account's GitHub picture into this server's bucket. Decoding a picture takes
 * time a sign-in should not wait for, and a download that fails is tried again by the queue.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { createJobHandler } from "@sdxc/jobs";
import { isFailure } from "@sdxc/result";

import jobs from "~/app/jobs";
import { importAvatar } from "~/app/services/avatar-import";

export default createJobHandler(jobs.avatars.import, async (ctx) => {
	ctx.log.set({ job: { name: "avatars.import" }, subject: { id: ctx.input.subjectId } });

	let outcome = await importAvatar(ctx, ctx.input.subjectId);
	if (isFailure(outcome)) return ctx.retry({ cause: outcome.error });
	ctx.log.set({ avatar: { import: outcome.data } });
});
