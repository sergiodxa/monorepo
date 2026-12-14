/**
 * The contract every `#platform/worker` variant implements: how the pool starts a thread, talks
 * to it and stops it, and the messages that cross. The pool is written once against it, so
 * Node, Bun, browsers and workerd differ only in the variant their resolver picks.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

/** One job handed to a thread: the handler file to import, the task to run and its arguments. */
export interface JobRequest {
	id: number;
	url: string;
	name: string;
	args: readonly unknown[];
}

/** An error a job threw, flattened so it crosses every runtime's structured clone the same way. */
export interface SerializedError {
	name: string;
	message: string;
	stack?: string;
}

/** What a thread sends back for the job `id`: any number of progress values, then one outcome. */
export type JobReply =
	| { id: number; type: "progress"; value: unknown }
	| { id: number; type: "result"; value: unknown }
	| { id: number; type: "error"; error: SerializedError };

/** What the pool hears from a thread it started. */
export interface ThreadListener {
	message(reply: JobReply): void;
	/** The thread died on its own (an uncaught error, an exit); called at most once. */
	exit(error: Error): void;
}

/** A started thread. `terminate()` is final and never reaches the listener's `exit`. */
export interface ThreadPort {
	/** Throws when a value in `request` cannot be cloned or transferred. */
	post(request: JobRequest, transfer: Transferable[]): void;
	/** Keeps the process alive while the thread works on a job. */
	ref(): void;
	/** Lets the process exit while the thread waits for work. */
	unref(): void;
	terminate(): void;
}

/** Which variant the resolver picked: tests and bundles assert on it. */
export type Variant = "node" | "web" | "inline";

/** Starts one thread, or is `undefined` where the runtime has none and jobs run inline. */
export type Spawn = ((listener: ThreadListener) => ThreadPort) | undefined;

/** What every `#platform/worker` variant default-exports. */
export interface WorkerPlatform {
	/** The file the runtime resolved, which the per-variant tests assert. */
	variant: Variant;
	spawn: Spawn;
}

/**
 * The job loop every thread runs, as source text so it starts from a `data:` or `blob:` URL:
 * no file has to sit beside the bundle, and a bundler has nothing to find. A job names a
 * handler file and a task; the loop imports the file once and runs the export whose `name` is
 * the task's. A value goes back through `post`; a throw, or a value that cannot be cloned,
 * sends a flattened error instead.
 */
export const JOB_LOOP = `
let modules = new Map();
let never = new AbortController().signal;
let fail = (id, error, post) => {
	let failure = error instanceof Error ? error : new Error(String(error));
	post({ id, type: "error", error: { name: failure.name, message: failure.message, stack: failure.stack } }, []);
	settled();
};
let settled = () => undefined;
let send = (id, value, transfer, post) => {
	try {
		post({ id, type: "result", value }, transfer);
	} catch (error) {
		return fail(id, error, post);
	}
	settled();
};
let find = (module, name) => {
	if (module.default?.name === name && typeof module.default.run === "function") return module.default;
	return Object.values(module).find((value) => value?.name === name && typeof value.run === "function");
};
let call = (module, { id, url, name, args }, post) => {
	let transfer = [];
	let thread = {
		signal: never,
		progress: (value) => post({ id, type: "progress", value }, []),
		transfer: (...items) => { transfer.push(...items); },
	};
	try {
		let handler = find(module, name);
		if (!handler) throw new TypeError(url + " exports no handler for the task " + name);
		let value = handler.run(...args, thread);
		if (typeof value?.then !== "function") return send(id, value, transfer, post);
		value.then((settled) => send(id, settled, transfer, post), (error) => fail(id, error, post));
	} catch (error) {
		fail(id, error, post);
	}
};
let handle = (request, post) => {
	let module = modules.get(request.url);
	if (module) return call(module, request, post);
	import(request.url).then(
		(loaded) => {
			modules.set(request.url, loaded);
			call(loaded, request, post);
		},
		(error) => fail(request.id, error, post),
	);
};
`;
