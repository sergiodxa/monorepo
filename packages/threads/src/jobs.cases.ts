/**
 * The job module the pool's tests run on every runtime: plain functions with only type
 * imports, so a Node thread loads it by stripping types, and one export per behaviour the
 * tests observe (values, throws, crashes, transfers, shared memory, progress, identity).
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { Thread } from "./thread.js";

/** Different in every thread that loads this module, so a test can tell threads apart. */
const IDENTITY = Math.random();

/** The smallest job: a value in, a value back. */
export function add(a: number, b: number): number {
	return a + b;
}

/** The thread's identity after holding it for `ms`, so concurrent calls land on different threads. */
export async function identity(ms = 0): Promise<number> {
	if (ms > 0) await new Promise((resolve) => setTimeout(resolve, ms));
	return IDENTITY;
}

/** Busy for `ms` on the thread, the way CPU-bound work holds it. */
export function spin(ms: number): number {
	let end = Date.now() + ms;
	let turns = 0;
	while (Date.now() < end) turns += 1;
	return turns;
}

/** Never settles until the thread is terminated, or, inline, until the job is aborted. */
export function hang(_ms: number, thread: Thread): Promise<string> {
	return new Promise((resolve) => {
		thread.signal.addEventListener("abort", () => resolve("stopped"), { once: true });
	});
}

/** Throws a `RangeError`, which the caller receives as the `cause` of a `failed` result. */
export function fail(message: string): never {
	throw new RangeError(message);
}

/** Kills its thread with an uncaught error outside the job, and never settles. */
export function crash(): Promise<never> {
	setTimeout(() => {
		throw new Error("The thread fell over");
	});
	return new Promise(() => undefined);
}

/** Returns a value that cannot be structured-cloned. */
export function unclonable(): () => void {
	return () => undefined;
}

/** Doubles every byte into a new buffer and transfers it back, with the input's length. */
export function double(bytes: Uint8Array, thread: Thread): { length: number; doubled: Uint8Array } {
	let doubled = bytes.map((byte) => byte * 2);
	thread.transfer(doubled.buffer);
	return { length: bytes.length, doubled };
}

/** Writes `rows` values into shared memory, reporting each one as it lands. */
export function rows(shared: SharedArrayBuffer, count: number, thread: Thread<number>): number {
	let view = new Int32Array(shared);
	for (let row = 0; row < count; row++) {
		Atomics.store(view, row, row + 1);
		thread.progress(row + 1);
	}
	return count;
}
