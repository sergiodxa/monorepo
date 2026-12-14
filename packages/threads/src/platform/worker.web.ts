/**
 * Threads through the Web Worker API, for browsers, Bun and any other runtime with a global
 * `Worker`: module workers started from a `blob:` URL, so a page needs `worker-src blob:` in
 * its CSP. Without a `Worker`, `spawn` is `undefined` and jobs run inline.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { JobReply, ThreadListener, ThreadPort, WorkerPlatform } from "./types.js";

import { JOB_LOOP } from "./types.js";

/** The worker's whole program: the job loop on the worker's global scope. */
const SOURCE = `${JOB_LOOP}
self.onmessage = (event) => handle(event.data, (reply, transfer) => self.postMessage(reply, transfer));
`;

/** Bun's `Worker` can stop holding the process open; a browser's has nothing to hold. */
interface RefCountedWorker extends Worker {
	ref?: () => void;
	unref?: () => void;
}

/** Whether this runtime has module workers, checked once when the module loads. */
const HAS_WORKERS = typeof Worker === "function";

/** The program's `blob:` URL, created once per page or process that can start workers. */
const SOURCE_URL = HAS_WORKERS
	? URL.createObjectURL(new Blob([SOURCE], { type: "text/javascript" }))
	: "";

/**
 * Starts a module worker. An uncaught error inside it counts as a crash: browsers keep such a
 * worker running, but its job will never answer, so it is terminated and reported once.
 */
function spawnWorker(listener: ThreadListener): ThreadPort {
	let worker: RefCountedWorker = new Worker(SOURCE_URL, { type: "module" });
	let ended = false;
	let crash = (error: Error) => {
		if (ended) return;
		ended = true;
		worker.terminate();
		listener.exit(error);
	};
	worker.addEventListener("message", (event: MessageEvent<JobReply>) =>
		listener.message(event.data),
	);
	worker.addEventListener("error", (event: ErrorEvent) => {
		event.preventDefault();
		crash(
			event.error instanceof Error ? event.error : new Error(event.message || "The thread crashed"),
		);
	});
	worker.addEventListener("messageerror", () =>
		crash(new Error("A message from the thread could not be read")),
	);
	return {
		post: (request, transfer) => worker.postMessage(request, transfer),
		ref: () => worker.ref?.(),
		unref: () => worker.unref?.(),
		terminate() {
			ended = true;
			worker.terminate();
		},
	};
}

/** Module workers, or inline jobs where the runtime has no `Worker`. */
export default {
	variant: "web",
	spawn: HAS_WORKERS ? spawnWorker : undefined,
} satisfies WorkerPlatform;
