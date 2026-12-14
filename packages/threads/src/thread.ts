/**
 * What a job's export receives after its arguments: its line back to the thread that called
 * it, to report progress, hand buffers back and hear about cancellation. Job modules import
 * only this type, so they load in a worker with nothing else from the package.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

/**
 * The thread an export runs for, passed as its last argument; on Cloudflare Workers that is
 * the current thread. A thread's job is terminated when the caller aborts, so `signal` matters
 * inline, where a cooperative job stops at its next check.
 *
 * @template P - What the job reports through `progress`
 * @example export function decode(bytes: Uint8Array, thread: Thread<number>) { thread.progress(1); }
 */
export interface Thread<P = unknown> {
	/** Aborts with the caller's reason when the job runs inline and the caller gives up. */
	signal: AbortSignal;
	/** Sends `value` to the caller's `Progress`; ignored when the caller passed none. */
	progress(value: P): void;
	/**
	 * Moves these buffers to the caller with the result instead of copying them. The job must
	 * not touch them afterwards; a buffer the module keeps between jobs is returned as a copy.
	 */
	transfer(...items: Transferable[]): void;
}
