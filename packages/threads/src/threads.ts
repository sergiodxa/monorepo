/**
 * The task runner: `createThreads` takes a contract, `map` attaches each task's handler (eager or
 * lazy), and `offload` runs a task on the pool with its arguments, result and progress typed
 * from the contract. A handler loads on the task's first offload and stays loaded.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { Failure, Result } from "@sdxc/result";

import { failure, isFailure, success, wrap } from "@sdxc/result";

import type { TaskDeclaration, TaskGroup } from "./contract.js";
import type { Pool } from "./pool.js";
import type { Progress } from "./progress.js";
import type { Lazy, TaskHandler } from "./task.js";

import { ThreadError } from "./error.js";
import { pool as sharedPool, RUN } from "./pool.js";

/** A handler as `map` takes it: loaded already, or loaded on first offload. */
type Mapped = TaskHandler | Lazy<TaskHandler>;

/** Whether `target` is a {@link Lazy} wrapper rather than a handler. */
function isLazy(target: Mapped): target is Lazy<TaskHandler> {
	return "load" in target;
}

/**
 * Runs a contract's tasks on a pool. Every task a caller offloads must be mapped first; an
 * unmapped one resolves to a `failed` error naming it.
 *
 * @template T - The contract
 */
export class Threads<T extends TaskGroup = TaskGroup> {
	/** The contract this runner was created with. */
	readonly tasks: T;
	/** The pool jobs run on: the shared one unless `createThreads` was given another. */
	readonly pool: Pool;

	#mapped = new Map<string, Mapped>();
	#loaded = new Map<string, Promise<Result<TaskHandler, Error>>>();

	/**
	 * @param options - The contract, and optionally a pool of its own
	 */
	constructor(options: Threads.Options<T>) {
		this.tasks = options.tasks;
		this.pool = options.pool ?? sharedPool;
	}

	/**
	 * Attaches the handler that runs `declaration`. Pass `lazy(() => import("./task.js"))` so its
	 * file loads only when the task is first offloaded; mapping a task again replaces its handler.
	 *
	 * @returns This runner, for chaining
	 */
	map<D extends TaskDeclaration>(
		declaration: D,
		handler: TaskHandler<D> | Lazy<TaskHandler<D>>,
	): this {
		this.#mapped.set(declaration.name, handler as Mapped);
		this.#loaded.delete(declaration.name);
		return this;
	}

	/**
	 * Runs `declaration`'s handler on a warm thread (inline on Cloudflare Workers) with
	 * `options.args`, resolving to its value. Arguments and results are structured-cloned except
	 * what `transfer` and `thread.transfer()` move.
	 *
	 * @returns The task's value, or a `ThreadError`; this never rejects
	 * @template D - The task's declaration
	 * @example let html = await threads.offload(taskset.markdown.render, { args: [markdown], signal });
	 */
	async offload<D extends TaskDeclaration>(
		declaration: D,
		...[options]: Threads.OffloadArgs<D>
	): Promise<Result<TaskDeclaration.Value<D>, ThreadError>> {
		let request = (options ?? {}) as Threads.OffloadOptions<D> & { args?: readonly unknown[] };
		let handler = await this.#handler(declaration.name);
		if (isFailure(handler)) return handler;
		let result = await this.pool[RUN](handler.data, {
			args: request.args ?? [],
			signal: request.signal,
			transfer: request.transfer,
			progress: request.progress as Progress<unknown> | undefined,
		});
		return result as Result<TaskDeclaration.Value<D>, ThreadError>;
	}

	/**
	 * The loaded handler for `name`, loading a lazy one once and sharing that load. A load whose
	 * request ended halfway starts again: Cloudflare Workers reject whoever waits for it.
	 */
	async #handler(name: string): Promise<Result<TaskHandler, ThreadError>> {
		let mapped = this.#mapped.get(name);
		if (!mapped) return failure(new ThreadError("failed", `No handler is mapped for ${name}`));
		if (!isLazy(mapped)) return success(mapped);
		let loading = this.#loaded.get(name);
		if (!loading) {
			loading = wrap(async () => (await mapped.load()).default);
			this.#loaded.set(name, loading);
		}
		let waited = await wrap(() => loading);
		if (!isFailure(waited) && !isFailure(waited.data)) return waited.data;
		if (this.#loaded.get(name) === loading) this.#loaded.delete(name);
		if (isFailure(waited)) return await this.#handler(name);
		let { error } = waited.data as Failure<Error>;
		return failure(
			new ThreadError("failed", `The handler for ${name} could not load: ${error.message}`, {
				cause: error,
			}),
		);
	}
}

/** The types {@link Threads} takes. */
export namespace Threads {
	/** What a runner is created with. */
	export interface Options<T extends TaskGroup> {
		tasks: T;
		/** The pool to run on; runners share one sized `min(4, cores - 1)` by default. */
		pool?: Pool;
	}

	/** How one task runs, beyond its arguments. */
	export interface RunOptions<D> {
		/**
		 * Drops the task while it is queued and terminates its thread while it runs (the pool
		 * starts a replacement); the result is an `aborted` error with the signal's reason.
		 */
		signal?: AbortSignal;
		/** Buffers in `args` to move to the thread instead of copying; they detach here. */
		transfer?: Transferable[];
		/** Receives every value the handler passes to `thread.progress()`. */
		progress?: Progress<TaskDeclaration.ProgressOf<D>>;
	}

	/** The options of `offload`: `args` is required unless the task takes none. */
	export type OffloadOptions<D> = RunOptions<D> &
		([] extends TaskDeclaration.Args<D>
			? { args?: TaskDeclaration.Args<D> }
			: { args: TaskDeclaration.Args<D> });

	/** `offload`'s options parameter, which may be left out when the task takes no arguments. */
	export type OffloadArgs<D> =
		[] extends TaskDeclaration.Args<D>
			? [options?: OffloadOptions<D>]
			: [options: OffloadOptions<D>];
}

/**
 * Creates the runner for a contract; map each task to its handler before offloading it.
 *
 * @param options - The contract, and optionally a pool of its own
 * @template T - The contract
 * @example let threads = createThreads({ tasks: taskset }).map(taskset.markdown.render, lazy(() => import("./render.js")));
 */
export function createThreads<T extends TaskGroup>(options: Threads.Options<T>): Threads<T> {
	return new Threads(options);
}
