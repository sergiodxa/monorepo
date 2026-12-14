/**
 * The one error a job's result carries when it did not produce a value, with a code a caller
 * branches on: the caller gave up, the thread died, the job threw, or the pool shut down. The
 * job's own error, rebuilt on this side, is the `cause`.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

/** Why a job has no value; `cause` holds the signal's reason, the crash or the job's error. */
export class ThreadError extends Error {
	override name = "ThreadError";

	/** What went wrong, the field a caller branches on. */
	readonly code: ThreadError.Code;

	/**
	 * @param code - What went wrong
	 * @param message - A description for logs, naming the module and export
	 * @param options - The underlying error or abort reason, as `cause`
	 */
	constructor(code: ThreadError.Code, message: string, options?: ErrorOptions) {
		super(message, options);
		this.code = code;
	}
}

/** The types {@link ThreadError} carries. */
export namespace ThreadError {
	/**
	 * `aborted` when the caller's signal fired, before or during the job; `crashed` when the
	 * thread died while running it; `failed` when the task has no handler, its file could not
	 * load, the handler threw, or a value could not cross between threads; `closed` when the pool was
	 * closed before the job finished.
	 */
	export type Code = "aborted" | "crashed" | "failed" | "closed";
}
