/**
 * Threads on Node: `worker_threads` workers started from a `data:` URL. Each worker retries a
 * missing `.js` module as `.ts`, so a job resolves from TypeScript sources in a checkout as it
 * does from a published build, where the `.js` file exists and the retry never runs.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import { Worker } from "node:worker_threads";

import type { JobReply, ThreadListener, ThreadPort, WorkerPlatform } from "./types.js";

import { JOB_LOOP } from "./types.js";

/** The worker's whole program: the `.ts` retry, then the job loop on `parentPort`. */
const SOURCE = `
import { parentPort } from "node:worker_threads";
import * as nodeModule from "node:module";
nodeModule.registerHooks?.({
	resolve(specifier, context, next) {
		try {
			return next(specifier, context);
		} catch (error) {
			if (error?.code !== "ERR_MODULE_NOT_FOUND" || !specifier.endsWith(".js")) throw error;
			return next(specifier.slice(0, -3) + ".ts", context);
		}
	},
});
${JOB_LOOP}
parentPort.on("message", (request) => handle(request, (reply, transfer) => parentPort.postMessage(reply, transfer)));
`;

/** The program as a URL, built once per process. */
const SOURCE_URL = new URL(`data:text/javascript,${encodeURIComponent(SOURCE)}`);

/**
 * Starts a worker; an uncaught error or an exit the pool did not ask for reaches `exit` once,
 * and a worker the pool terminates reports nothing.
 */
function spawn(listener: ThreadListener): ThreadPort {
	let worker = new Worker(SOURCE_URL);
	let ended = false;
	let failure: Error | undefined;
	worker.on("message", (reply: JobReply) => listener.message(reply));
	worker.on("error", (error: Error) => {
		failure = error;
	});
	worker.on("messageerror", (error: Error) => {
		failure = error;
		void worker.terminate();
	});
	worker.on("exit", (code: number) => {
		if (ended) return;
		ended = true;
		listener.exit(failure ?? new Error(`The thread exited with code ${code}`));
	});
	return {
		post: (request, transfer) => worker.postMessage(request, transfer as never[]),
		ref: () => worker.ref(),
		unref: () => worker.unref(),
		terminate() {
			ended = true;
			void worker.terminate();
		},
	};
}

/** `worker_threads`, on Node. */
export default { variant: "node", spawn } satisfies WorkerPlatform;
