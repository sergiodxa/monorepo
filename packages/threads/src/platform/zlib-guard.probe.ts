/**
 * A script that aborts five tasks while each decompresses in a loop, then prints how each one
 * ended and calls `process.exit()` with a sixth still running. `zlib-guard.test.ts` runs it with
 * slow zlib handles, so nearly every stop arrives while one is being built.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import { isFailure } from "@sdxc/result";

import zlibTasks from "../cases/zlib.cases.js";
import { createThreads, lazy, Pool } from "../index.js";

let threads = createThreads({ tasks: zlibTasks, pool: new Pool({ size: 1 }) }).map(
	zlibTasks.inflateForever,
	lazy(() => import("../cases/zlib-handler.cases.js")),
);

/** Starts the endless task and resolves once its loop runs. */
async function start(signal?: AbortSignal): Promise<() => Promise<string>> {
	let started = new SharedArrayBuffer(4);
	let running = threads.offload(zlibTasks.inflateForever, { args: [started], signal });
	while (Atomics.load(new Int32Array(started), 0) === 0) {
		await new Promise((resolve) => setTimeout(resolve, 5));
	}
	return async () => {
		let result = await running;
		return isFailure(result) ? result.error.code : "finished";
	};
}

let outcomes: string[] = [];
for (let round = 0; round < 5; round++) {
	let controller = new AbortController();
	let outcome = await start(controller.signal);
	await new Promise((resolve) => setTimeout(resolve, round * 7));
	controller.abort();
	outcomes.push(await outcome());
}
await start();
await new Promise<void>((resolve) =>
	process.stdout.write(JSON.stringify(outcomes), () => resolve()),
);
process.exit(0);
