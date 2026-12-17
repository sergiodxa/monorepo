/**
 * Decompresses one small text over and over, a new zlib handle each time, the way a task that
 * reads many compressed records does. It ends only when its thread is terminated.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import { deflateSync, inflateSync } from "node:zlib";

import { createTask } from "../task.js";

import zlibTasks from "./zlib.cases.js";

/** Counts each text into `started`, so the caller knows when the loop runs. */
export default createTask(import.meta.url, zlibTasks.inflateForever, (started) => {
	let count = new Int32Array(started);
	let compressed = deflateSync("text");
	for (;;) {
		inflateSync(compressed);
		Atomics.add(count, 0, 1);
	}
});
