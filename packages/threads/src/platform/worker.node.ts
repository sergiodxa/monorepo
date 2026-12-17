/**
 * Threads on Node: `worker_threads` workers started from a `data:` URL. Each worker retries a
 * missing `.js` module as `.ts`, so a job resolves from TypeScript sources in a checkout as it
 * does from a published build, where the `.js` file exists and the retry never runs.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import { MessageChannel, Worker } from "node:worker_threads";

import type { JobReply, ThreadListener, ThreadPort, WorkerPlatform } from "./types.js";

import { JOB_LOOP } from "./types.js";
import { holdZlib, needsZlibGuard, ZLIB_GUARD } from "./zlib-guard.js";

/** Whether terminating a thread has to wait for the zlib handle it may be building. */
const GUARDS_ZLIB = needsZlibGuard(process.versions);

/** The zlib locks of the threads alive now, which an exiting process holds before it ends them. */
const GUARDS = new Set<Int32Array<SharedArrayBuffer>>();

if (GUARDS_ZLIB) {
	process.once("exit", () => {
		for (let guard of GUARDS) holdZlib(guard);
	});
}

/** The worker's whole program: the `.ts` retry, then the job loop on `parentPort`. */
const SOURCE = `
import { receiveMessageOnPort, workerData } from "node:worker_threads";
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
let { port, requests, guard } = workerData;
${GUARDS_ZLIB ? ZLIB_GUARD : ""}
let post = (reply, transfer) => transfer.length > 0 ? port.postMessage(reply, transfer) : port.postMessage(reply);
let running = 0;
let seen = 0;
let waiting = false;
let idle = () => {
	waiting = true;
	while (running === 0) {
		Atomics.wait(requests, 0, seen);
		seen = Atomics.load(requests, 0);
		let entry;
		while ((entry = receiveMessageOnPort(port)) !== undefined) {
			running += 1;
			handle(entry.message, post);
		}
	}
	waiting = false;
};
settled = () => {
	running -= 1;
	if (running === 0 && !waiting) idle();
};
setInterval(() => undefined, 2 ** 30);
idle();
`;

/** The program as a URL, built once per process. */
const SOURCE_URL = new URL(`data:text/javascript,${encodeURIComponent(SOURCE)}`);

/**
 * Starts a worker; an uncaught error or an exit the pool did not ask for reaches `exit` once,
 * and a worker the pool terminates reports nothing.
 */
function spawn(listener: ThreadListener): ThreadPort {
	let { port1, port2 } = new MessageChannel();
	let requests = new Int32Array(new SharedArrayBuffer(4));
	let guard = new Int32Array(new SharedArrayBuffer(4));
	let worker = new Worker(SOURCE_URL, {
		workerData: { port: port2, requests, guard },
		transferList: [port2],
	});
	GUARDS.add(guard);
	let ended = false;
	let failure: Error | undefined;
	let stop = () => {
		if (GUARDS_ZLIB) holdZlib(guard);
		void worker.terminate();
	};
	port1.on("message", (reply: JobReply) => listener.message(reply));
	worker.on("error", (error: Error) => {
		failure = error;
	});
	worker.on("messageerror", (error: Error) => {
		failure = error;
		stop();
	});
	worker.on("exit", (code: number) => {
		GUARDS.delete(guard);
		if (ended) return;
		ended = true;
		listener.exit(failure ?? new Error(`The thread exited with code ${code}`));
	});
	return {
		post(request, transfer) {
			if (transfer.length > 0) port1.postMessage(request, transfer as never[]);
			else port1.postMessage(request);
			Atomics.add(requests, 0, 1);
			Atomics.notify(requests, 0, 1);
		},
		ref() {
			worker.ref();
			port1.ref();
		},
		unref() {
			worker.unref();
			port1.unref();
		},
		terminate() {
			ended = true;
			port1.close();
			stop();
		},
	};
}

/** `worker_threads`, on Node. */
export default { variant: "node", spawn } satisfies WorkerPlatform;
