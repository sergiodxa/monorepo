/**
 * The handlers for the benchmark's contract, the same work piscina and tinypool run: `bounce`
 * transfers its buffer back through the `Thread`, the others return their result copied.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import { createTask } from "../src/task.js";

import taskset from "./tasks.js";

/** Returns its input, structured-cloned both ways: the cost of the hop itself. */
export const echo = createTask(import.meta.url, taskset.echo, (value) => value);

/** Returns the buffer it received, moved back rather than copied. */
export const bounce = createTask(import.meta.url, taskset.bounce, (buffer, thread) => {
	thread.transfer(buffer);
	return buffer;
});

/** Holds the thread for `ms`, the way a short CPU-bound job does. */
export const spin = createTask(import.meta.url, taskset.spin, (ms) => {
	let end = performance.now() + ms;
	let turns = 0;
	while (performance.now() < end) turns += 1;
	return turns;
});
