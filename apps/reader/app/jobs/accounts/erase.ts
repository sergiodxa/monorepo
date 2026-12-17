/**
 * The erasure of one deleted account, run as a job so the identity provider is answered at once
 * and a step that fails is tried again in minutes. The row it works from outlives the job, so
 * the daily sweep finishes what its last attempt left.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { createJobHandler } from "@sdxc/jobs";
import { isFailure, wrap } from "@sdxc/result";

import jobs from "~/app/jobs";
import { eraseAccount } from "~/app/services/account-erasure";

/** Erases the person, and asks for another attempt when a step failed. */
export default createJobHandler(jobs.accounts.erase, async (ctx) => {
	ctx.log.set({ user: { id: ctx.input.subject } });

	let erased = await wrap(() => eraseAccount(ctx.input.subject));
	if (!isFailure(erased)) return;

	return ctx.retry({ delay: "5 minutes", reason: erased.error.message });
});
