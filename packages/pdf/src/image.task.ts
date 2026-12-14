/**
 * The thread's side of `pdf.image()` and a `maxDpi` downscale: the same preparation the
 * calling thread runs inline, unsliced, with every codec inline on this thread. Its samples
 * move back rather than being copied. A thread imports this file by its URL.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import { createTask } from "@sdxc/threads";

import { outcomeBuffers, prepare, toOutcome } from "./prepare.js";
import taskset from "./tasks.js";

export default createTask(import.meta.url, taskset.pdf.image, async (request, thread) => {
	let outcome = toOutcome(
		await prepare({ ...request, owned: true }, { thread: false, budget: Infinity }),
	);
	thread.transfer(...outcomeBuffers(outcome));
	return outcome;
});
