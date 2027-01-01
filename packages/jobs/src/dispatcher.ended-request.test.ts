/**
 * Executable specification for a job whose handler was loading when its invocation ended: the next
 * delivery runs it, on the runtime a deployed Worker runs on.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { expect, test } from "vitest";

import { runWorker } from "../../../test/ended-request.js";

/** Delivers one message per request and reports how it settled. */
const WORKER = `
	import { createJobDispatcher, createJobHandler, job, jobs } from "./index.js";

	let map = jobs({ clean: job({ cron: "0 0 * * *" }) });
	let loads = 0;
	let runs = 0;
	let dispatcher = createJobDispatcher();
	dispatcher.map(map.clean, async () => {
		loads += 1;
		await new Promise((resolve) => setTimeout(resolve, loads === 1 ? 60_000 : 0));
		return { default: createJobHandler(map.clean, () => { runs += 1; }) };
	});

	async function answer() {
		runs = 0;
		let settlement = await dispatcher.deliver({ id: "1", body: { job: "clean" }, attempts: 1 });
		return settlement.type + " ran " + runs + " after " + loads + " loads";
	}

	export default {
		async fetch(request) {
			if (new URL(request.url).pathname !== "/cut") return new Response(await answer());
			answer().catch(() => {});
			return new Response("cut");
		},
	};
`;

test("a job runs after the invocation that was loading its handler ended", async () => {
	await using worker = await runWorker(import.meta.dirname, WORKER);
	await worker.get("/cut");

	expect(await worker.get("/")).toBe("ack ran 1 after 2 loads");
	expect(await worker.get("/")).toBe("ack ran 1 after 2 loads");
});
