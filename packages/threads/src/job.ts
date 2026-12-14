/**
 * What a job's export receives after its arguments, wherever it runs: a signal, a way to report
 * progress and a way to transfer the buffers it returns. Job modules import only this type, so
 * they load in a thread with nothing else from the package.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

/**
 * The last argument of every job call. On a thread the job is terminated when the caller
 * aborts, so `signal` matters inline, where a cooperative job stops at its next check.
 *
 * @template P - What the job reports through `progress`
 * @example export async function decode(bytes: Uint8Array, job: Job<number>) { job.progress(1); }
 */
export interface Job<P = unknown> {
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
