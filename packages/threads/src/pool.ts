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
import type { Thread } from "./thread.js";

import { ThreadError } from "./error.js";
import { END, PUSH } from "./progress.js";

/** A job waiting for, or running on, a thread. */
interface Task {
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
	task: Task | undefined;
}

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
function describe(task: Pick<Task, "url" | "name">): string {
	return `${task.name} from ${task.url}`;
}

/**
 * A set of warm threads. `offload` sends a job to an idle thread, starting one while fewer than
 * `size` exist, and queues it otherwise. Where the runtime has no threads (Cloudflare Workers),
 * every job runs inline instead, and `threaded` is `false`.
 *
 * @example let pool = new Pool({ size: 2 }); let result = await pool.offload(url, "resize", [image]);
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
	#queue: Task[] = [];
	#nextId = 1;

	/**
	 * @param options - The pool's size, `min(4, cores - 1)` by default
	 */
	constructor(options: Pool.Options = {}) {
		this.size = Math.max(1, Math.floor(options.size ?? defaultSize()));
	}

	/**
	 * Imports `module` on a thread and calls its export `name` with `args` and a {@link Thread},
	 * resolving to what it returns. Arguments are structured-cloned, except what `transfer` lists.
	 *
	 * @param module - The job module's absolute URL, usually `new URL("./job.js", import.meta.url)`
	 * @param name - The export to call; it may be async
	 * @param args - The arguments before the `Thread`
	 * @param options - A signal, buffers to transfer, a progress channel and an inline loader
	 * @returns The export's value, or a `ThreadError`; this never rejects
	 * @template T - The value the export resolves to
	 */
	offload<T = unknown>(
		module: URL | string,
		name: string,
		args: readonly unknown[] = [],
		options: Pool.OffloadOptions = {},
	): Promise<Result<T, ThreadError>> {
		let url = String(module);
		let { signal, progress } = options;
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
		if (platform.spawn === undefined) return this.#inline<T>(url, name, args, options);
		return new Promise((resolve) => {
			let task: Task = {
				id: this.#nextId++,
				url,
				name,
				args,
				transfer: options.transfer ?? [],
				progress,
				signal,
				resolve: resolve as Task["resolve"],
				release: () => signal?.removeEventListener("abort", onAbort),
			};
			let onAbort = () => this.#abort(task);
			signal?.addEventListener("abort", onAbort, { once: true });
			this.#queue.push(task);
			this.#dispatch();
		});
	}

	/**
	 * Terminates every thread. Running and queued jobs resolve to a `closed` error; a later
	 * `offload` starts threads again.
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
			let task = this.#queue.shift() as Task;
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
	#abort(task: Task): void {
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

	#settle(task: Task, result: Result<unknown, ThreadError>): void {
		task.release();
		task.progress?.[END]();
		task.resolve(result);
	}

	/**
	 * Runs the job on the current thread. An abort resolves at once and aborts `thread.signal`, so
	 * a job that checks it stops; its eventual value is discarded.
	 */
	async #inline<T>(
		url: string,
		name: string,
		args: readonly unknown[],
		options: Pool.OffloadOptions,
	): Promise<Result<T, ThreadError>> {
		let { signal, progress, load } = options;
		let controller = new AbortController();
		let thread: Thread = {
			signal: controller.signal,
			progress: (value) => progress?.[PUSH](value),
			transfer: () => undefined,
		};
		let onAbort = () => undefined;
		let aborted = new Promise<Result<T, ThreadError>>((resolve) => {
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
		let work = (async (): Promise<Result<T, ThreadError>> => {
			let called = await wrap(async () => {
				let loaded = (await (load ? load() : import(/* @vite-ignore */ url))) as Record<
					string,
					unknown
				>;
				let exported = loaded[name];
				if (typeof exported !== "function")
					throw new TypeError(`${url} has no exported function named ${name}`);
				return (await exported(...args, thread)) as T;
			});
			if (!isFailure(called)) return called;
			return failure(
				new ThreadError("failed", `${name} from ${url} failed: ${called.error.message}`, {
					cause: called.error,
				}),
			);
		})();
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

	/** How one job runs. */
	export interface OffloadOptions {
		/**
		 * Drops the job while it is queued and terminates its thread while it runs (the pool
		 * starts a replacement); the result is an `aborted` error with the signal's reason.
		 */
		signal?: AbortSignal;
		/** Buffers in `args` to move to the thread instead of copying; they detach here. */
		transfer?: Transferable[];
		/** Receives every value the job passes to `thread.progress()`. */
		progress?: Progress<unknown>;
		/**
		 * Imports the module where jobs run inline (Cloudflare Workers). A static
		 * `() => import("./job.js")` here is what lets a Worker bundler include the module.
		 */
		load?: () => Promise<object>;
	}
}

/** The process's (or page's) pool, sized by default; its threads start on its first job. */
export const pool = new Pool();

/**
 * Runs a job on the shared {@link pool}: imports `module` on a warm thread and calls its export
 * `name` with `args` and a {@link Thread}.
 *
 * @returns The export's value, or a `ThreadError` that says why there is none
 * @template T - The value the export resolves to
 * @example let result = await offload<number>(new URL("./math.js", import.meta.url), "add", [1, 2]);
 */
export function offload<T = unknown>(
	module: URL | string,
	name: string,
	args?: readonly unknown[],
	options?: Pool.OffloadOptions,
): Promise<Result<T, ThreadError>> {
	return pool.offload<T>(module, name, args, options);
}
