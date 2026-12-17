/**
 * Asks once a day for the picture checks that never finished, so an outage of the service delays
 * a picture and never leaves it waiting for good.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { createJobHandler } from "@sdxc/jobs";

import jobs from "~/app/jobs";
import { queueLostPictureChecks } from "~/app/services/profile-picture";

export default createJobHandler(jobs.avatars.recheck, async (ctx) => {
	let queued = await queueLostPictureChecks(ctx, Date.now());
	ctx.log.set({ job: { name: "avatars.recheck" }, pictures: { queued } });
});
