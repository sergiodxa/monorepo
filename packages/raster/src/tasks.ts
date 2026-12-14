/**
 * The task `@sdxc/raster` runs on a thread: replaying a canvas's recording into pixels.
 * Declarations only, so importing the contract loads no drawing code.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { Image } from "@sdxc/image";

import { task, tasks } from "@sdxc/threads";

import type { RenderJob } from "./job.js";

/**
 * What a render on a thread answers: the pixels, or the message of what the replay threw, so a
 * thread that loaded the handler never fails the task and a `failed` task means it could not load.
 */
export type RenderOutcome = { image: Image } | { error: string };

export default tasks({
	raster: {
		render: task<(job: RenderJob) => RenderOutcome>(),
	},
});
