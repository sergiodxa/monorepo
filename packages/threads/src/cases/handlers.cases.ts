/**
 * The handlers for the test contract, gathered in one file so the tests map them eagerly; a
 * thread imports the file and picks each by its task's name. They import only the contract and
 * types, so a Node thread loads them by stripping types.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import { createTask } from "../task.js";

import contract from "./contract.cases.js";

/** Different in every thread that loads this module, so a test can tell threads apart. */
const IDENTITY = Math.random();

/** The smallest task: a value in, a value back. */
export const add = createTask(import.meta.url, contract.add, (a, b) => a + b);

/** The thread's identity after holding it for `ms`, so concurrent calls land on different threads. */
export const identity = createTask(import.meta.url, contract.identity, async (ms = 0) => {
	if (ms > 0) await new Promise((resolve) => setTimeout(resolve, ms));
	return IDENTITY;
});

/** Busy for `ms` on the thread, the way CPU-bound work holds it. */
export const spin = createTask(import.meta.url, contract.spin, (ms) => {
	let end = Date.now() + ms;
	let turns = 0;
	while (Date.now() < end) turns += 1;
	return turns;
});

/** Never settles until the thread is terminated, or, inline, until the task is aborted. */
export const hang = createTask(
	import.meta.url,
	contract.hang,
	(_ms, thread) =>
		new Promise<string>((resolve) => {
			thread.signal.addEventListener("abort", () => resolve("stopped"), { once: true });
		}),
);

/** Throws a `RangeError`, which the caller receives as the `cause` of a `failed` result. */
export const fail = createTask(import.meta.url, contract.fail, (message) => {
	throw new RangeError(message);
});

/** Kills its thread with an uncaught error outside the task, and never settles. */
export const crash = createTask(import.meta.url, contract.crash, () => {
	setTimeout(() => {
		throw new Error("The thread fell over");
	});
	return new Promise<never>(() => undefined);
});

/** Returns a value that cannot be structured-cloned. */
export const unclonable = createTask(import.meta.url, contract.unclonable, () => () => undefined);

/** Doubles every byte into a new buffer and transfers it back, with the input's length. */
export const double = createTask(import.meta.url, contract.double, (bytes, thread) => {
	let doubled = bytes.map((byte) => byte * 2);
	thread.transfer(doubled.buffer);
	return { length: bytes.length, doubled };
});

/** Writes `count` values into shared memory, reporting each one as it lands. */
export const rows = createTask(import.meta.url, contract.rows, (shared, count, thread) => {
	let view = new Int32Array(shared);
	for (let row = 0; row < count; row++) {
		Atomics.store(view, row, row + 1);
		thread.progress(row + 1);
	}
	return count;
});
