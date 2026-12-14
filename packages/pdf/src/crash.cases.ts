/**
 * Handlers `crash.test.ts` maps in place of the real image task: one that kills its thread with
 * an uncaught error and never settles, and one whose file a thread cannot import.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import { createTask } from "@sdxc/threads";

import taskset from "./tasks.js";

/** Kills its thread with an uncaught error outside the task, and never settles. */
export default createTask(import.meta.url, taskset.pdf.image, () => {
	setTimeout(() => {
		throw new Error("The thread fell over");
	});
	return new Promise<never>(() => undefined);
});

/** A handler that names a file which does not exist, so a thread fails to load it. */
export const missing = createTask(
	new URL("./missing.task.js", import.meta.url).href,
	taskset.pdf.image,
	() => new Promise<never>(() => undefined),
);
