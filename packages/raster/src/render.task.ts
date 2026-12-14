/**
 * The thread's side of a render: the same replay `render()` runs inline, run to the end with
 * nothing to yield to, and the pixels moved back to the caller. A thread imports this file by
 * its URL, so it holds the replay alone, with no font parser.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import { createTask } from "@sdxc/threads";

import { readAll, replay } from "./job.js";
import taskset from "./tasks.js";

export default createTask(import.meta.url, taskset.raster.render, (job, thread) => {
	try {
		let steps = replay(job);
		let next = steps.next();
		while (!next.done) next = steps.next();
		let image = readAll(next.value);
		thread.transfer(image.data.buffer);
		return { image };
	} catch (error) {
		return { error: error instanceof Error ? error.message : String(error) };
	}
});
