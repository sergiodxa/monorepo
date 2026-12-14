/**
 * The jobs every compared pool runs, written for this package: each takes one argument, as
 * piscina and tinypool pass a task, and `bounce` transfers its buffer back through the `Thread`.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { Thread } from "../src/thread.js";

/** Returns its input, structured-cloned both ways: the cost of the hop itself. */
export function echo<T>(value: T): T {
	return value;
}

/** Returns the buffer it received, moved back rather than copied. */
export function bounce(buffer: ArrayBuffer, thread: Thread): ArrayBuffer {
	thread.transfer(buffer);
	return buffer;
}

/** Holds the thread for `ms`, the way a short CPU-bound job does. */
export function spin(ms: number): number {
	let end = performance.now() + ms;
	let turns = 0;
	while (performance.now() < end) turns += 1;
	return turns;
}
