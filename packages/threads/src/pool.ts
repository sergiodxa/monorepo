/**
 * The pool: warm threads that each run one job at a time, a FIFO queue in front of them, and
 * the inline path for runtimes without threads. Threads start on demand, hold the process open
 * only while busy, and a thread that crashes or is terminated for an abort is replaced.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { Result } from "@sdxc/result";

import { failure, isFailure, success, wrap } from "@sdxc/result";

import platform from "#platform/worker";

import type { JobReply, SerializedError, ThreadPort } from "./platform/types.js";
import type { Progress } from "./progress.js";
import type { TaskHandler } from "./task.js";
import type { Thread } from "./thread.js";

import { ThreadError } from "./error.js";
import { END, PUSH } from "./progress.js";

/** A job waiting for, or running on, a thread. */
interface Queued {
	id: number;
	url: string;
	name: string;
	args: readonly unknown[];
	transfer: Transferable[];
	progress: Progress<unknown> | undefined;
	signal: AbortSignal | undefined;
	resolve(result: Result<unknown, ThreadError>): void;
	/** Stops watching the signal; set once the task is queued. */
	release(): void;
}

/** A started worker and the task it runs, `undefined` while idle. */
interface Slot {
	port: ThreadPort;
	task: Queued | undefined;
}

/** The key `Threads` runs jobs through; it stays out of the package's public entry. */
export const RUN = Symbol("@sdxc/threads/run");

/** `min(4, cores - 1)`, and never below one, so the main thread keeps a core of its own. */
function defaultSize(): number {
	let cores = globalThis.navigator?.hardwareConcurrency ?? 2;
	return Math.max(1, Math.min(4, cores - 1));
}

/** The job's error as the `cause` of a `failed` result, with its own name and stack. */
function rebuild(serialized: SerializedError): Error {
	let error = new Error(serialized.message);
	error.name = serialized.name;
	if (serialized.stack) error.stack = serialized.stack;
	return error;
}

/** Where a job's module is, for messages. */
function describe(task: Pick<Queued, "url" | "name">): string {
	return `${task.name} from ${task.url}`;
}

/**
 * A set of warm threads that runners share. A job goes to an idle thread, starting one while
 * fewer than `size` exist, and queues otherwise. Where the runtime has no threads (Cloudflare
 * Workers), every job runs inline instead, and `threaded` is `false`.
 *
 * @example let threads = createThreads({ tasks: taskset, pool: new Pool({ size: 2 }) });
 */
export class Pool {
	/** The most threads this pool runs at once. */
	readonly size: number;
	/** Whether jobs run on threads; `false` where the runtime has none and they run inline. */
	readonly threaded = platform.spawn !== undefined;
	/**
	 * Whether a `SharedArrayBuffer` can be created here, so a job and its caller can share
	 * memory: always on Node, Bun and workerd, and in a browser on cross-origin isolated pages.
	 */
	readonly sharedMemory =
		typeof SharedArrayBuffer === "function" && globalThis.crossOriginIsolated !== false;

	#threads = new Set<Slot>();
	#queue: Queued[] = [];
	#nextId = 1;

	/**
	 * @param options - The pool's size, `min(4, cores - 1)` by default
	 */
	constructor(options: Pool.Options = {}) {
		this.size = Math.max(1, Math.floor(options.size ?? defaultSize()));
	}

	/**
	 * Runs `handler` with `request.args` on a thread, or inline where there are none. `Threads`
	 * calls this once it has loaded the handler; it never rejects.
	 */
	[RUN](handler: TaskHandler, request: Pool.Request): Promise<Result<unknown, ThreadError>> {
		let { url, name } = handler;
		let { signal, progress } = request;
		if (signal?.aborted) {
			progress?.[END]();
			return Promise.resolve(
				failure(
					new ThreadError("aborted", `${name} from ${url} was aborted before it started`, {
						cause: signal.reason,
					}),
				),
			);
		}
		if (platform.spawn === undefined) return this.#inline(handler, request);
		return new Promise((resolve) => {
			let queued: Queued = {
				id: this.#nextId++,
				url,
				name,
				args: request.args,
				transfer: request.transfer ?? [],
				progress,
				signal,
				resolve,
				release: () => signal?.removeEventListener("abort", onAbort),
			};
			let onAbort = () => this.#abort(queued);
			signal?.addEventListener("abort", onAbort, { once: true });
			this.#queue.push(queued);
			this.#dispatch();
		});
	}

	/**
	 * Terminates every thread. Running and queued jobs resolve to a `closed` error; a later job
	 * starts threads again.
	 */
	close(): void {
		for (let thread of this.#threads) {
			thread.port.terminate();
			if (thread.task) {
				this.#settle(
					thread.task,
					failure(new ThreadError("closed", `The pool closed while ${describe(thread.task)} ran`)),
				);
			}
		}
		this.#threads.clear();
		for (let task of this.#queue.splice(0)) {
			this.#settle(
				task,
				failure(new ThreadError("closed", `The pool closed before ${describe(task)} started`)),
			);
		}
	}

	/** Hands queued tasks to idle threads, starting threads up to `size`. */
	#dispatch(): void {
		while (this.#queue.length > 0) {
			let thread = this.#idle() ?? this.#start();
			if (!thread) return;
			let task = this.#queue.shift() as Queued;
			thread.task = task;
			thread.port.ref();
			let request = { id: task.id, url: task.url, name: task.name, args: task.args };
			let posted = wrap(() => thread.port.post(request, task.transfer));
			if (isFailure(posted)) {
				this.#finish(
					thread,
					failure(
						new ThreadError("failed", `The arguments of ${describe(task)} could not be sent`, {
							cause: posted.error,
						}),
					),
				);
			}
		}
	}

	#idle(): Slot | undefined {
		for (let thread of this.#threads) if (!thread.task) return thread;
		return undefined;
	}

	/** Starts a thread when the pool has room, idle and not holding the process open. */
	#start(): Slot | undefined {
		let { spawn } = platform;
		if (!spawn || this.#threads.size >= this.size) return undefined;
		let thread: Slot = {
			task: undefined,
			port: spawn({
				message: (reply) => this.#reply(thread, reply),
				exit: (error) => this.#crash(thread, error),
			}),
		};
		thread.port.unref();
		this.#threads.add(thread);
		return thread;
	}

	#reply(thread: Slot, reply: JobReply): void {
		let task = thread.task;
		if (!task || task.id !== reply.id) return;
		if (reply.type === "progress") return task.progress?.[PUSH](reply.value);
		if (reply.type === "result") return this.#finish(thread, success(reply.value));
		let cause = rebuild(reply.error);
		this.#finish(
			thread,
			failure(new ThreadError("failed", `${describe(task)} failed: ${cause.message}`, { cause })),
		);
	}

	/** Resolves the thread's task and gives the thread the next one. */
	#finish(thread: Slot, result: Result<unknown, ThreadError>): void {
		let task = thread.task;
		thread.task = undefined;
		thread.port.unref();
		if (task) this.#settle(task, result);
		this.#dispatch();
	}

	/** A thread died on its own: its task fails, and a replacement starts warm. */
	#crash(thread: Slot, error: Error): void {
		this.#threads.delete(thread);
		let task = thread.task;
		if (task) {
			this.#settle(
				task,
				failure(
					new ThreadError("crashed", `The thread running ${describe(task)} crashed`, {
						cause: error,
					}),
				),
			);
		}
		this.#replace();
	}

	/** Drops a queued task, or terminates the thread running it and starts another. */
	#abort(task: Queued): void {
		let reason = task.signal?.reason;
		let queued = this.#queue.indexOf(task);
		if (queued !== -1) {
			this.#queue.splice(queued, 1);
			this.#settle(
				task,
				failure(
					new ThreadError("aborted", `${describe(task)} was aborted before it started`, {
						cause: reason,
					}),
				),
			);
			return;
		}
		for (let thread of this.#threads) {
			if (thread.task !== task) continue;
			thread.port.terminate();
			this.#threads.delete(thread);
			this.#settle(
				task,
				failure(
					new ThreadError("aborted", `${describe(task)} was aborted while it ran`, {
						cause: reason,
					}),
				),
			);
			this.#replace();
			return;
		}
	}

	/** Starts a thread in place of one that is gone, then runs whatever waits. */
	#replace(): void {
		this.#start();
		this.#dispatch();
	}

	#settle(task: Queued, result: Result<unknown, ThreadError>): void {
		task.release();
		task.progress?.[END]();
		task.resolve(result);
	}

	/**
	 * Runs the handler on the current thread. An abort resolves at once and aborts
	 * `thread.signal`, so a handler that checks it stops; its eventual value is discarded.
	 */
	async #inline(
		handler: TaskHandler,
		request: Pool.Request,
	): Promise<Result<unknown, ThreadError>> {
		let { url, name } = handler;
		let { signal, progress } = request;
		let controller = new AbortController();
		let thread: Thread<unknown> = {
			signal: controller.signal,
			progress: (value) => progress?.[PUSH](value),
			transfer: () => undefined,
		};
		let onAbort = () => undefined;
		let aborted = new Promise<Result<unknown, ThreadError>>((resolve) => {
			onAbort = () => {
				controller.abort(signal?.reason);
				resolve(
					failure(
						new ThreadError("aborted", `${name} from ${url} was aborted while it ran`, {
							cause: signal?.reason,
						}),
					),
				);
			};
			signal?.addEventListener("abort", onAbort, { once: true });
		});
		let run = handler.run as (...args: unknown[]) => unknown;
		let work = wrap(async () => await run(...request.args, thread)).then(
			(called): Result<unknown, ThreadError> =>
				isFailure(called)
					? failure(
							new ThreadError("failed", `${name} from ${url} failed: ${called.error.message}`, {
								cause: called.error,
							}),
						)
					: called,
		);
		let result = await Promise.race([work, aborted]);
		signal?.removeEventListener("abort", onAbort);
		progress?.[END]();
		return result;
	}
}

/** The types {@link Pool} takes. */
export namespace Pool {
	/** How a pool is sized. */
	export interface Options {
		/**
		 * The most threads at once; each runs one job at a time.
		 *
		 * @default Math.min(4, cores - 1)
		 */
		size?: number;
	}

	/** One job for the pool, as `Threads` hands it over. */
	export interface Request {
		args: readonly unknown[];
		signal?: AbortSignal;
		transfer?: Transferable[];
		progress?: Progress<unknown>;
	}
}

/** The process's (or page's) pool, which every runner shares unless given its own. */
export const pool = new Pool();
