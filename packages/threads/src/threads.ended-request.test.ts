/**
 * Executable specification for a task whose handler was loading when its request ended: the next
 * request runs it, on the runtime a deployed Worker runs on.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { expect, test } from "vitest";

import { runWorker } from "../../../test/ended-request.js";

/** Offloads one lazily mapped task per request. */
const WORKER = `
	import { createTask, createThreads, lazy, task, tasks } from "./index.js";

	let declared = tasks({ double: task() });
	let loads = 0;
	let threads = createThreads({ tasks: declared });
	threads.map(declared.double, lazy(async () => {
		loads += 1;
		await new Promise((resolve) => setTimeout(resolve, loads === 1 ? 60_000 : 0));
		return { default: createTask(import.meta.url, declared.double, (value) => value * 2) };
	}));

	async function answer() {
		let result = await threads.offload(declared.double, { args: [21] });
		return (result.data ?? String(result.error)) + " after " + loads + " loads";
	}

	export default {
		async fetch(request) {
			if (new URL(request.url).pathname !== "/cut") return new Response(await answer());
			answer().catch(() => {});
			return new Response("cut");
		},
	};
`;

test("a task runs after the request that was loading its handler ended", async () => {
	await using worker = await runWorker(import.meta.dirname, WORKER);
	await worker.get("/cut");

	expect(await worker.get("/")).toBe("42 after 2 loads");
	expect(await worker.get("/")).toBe("42 after 2 loads");
});
