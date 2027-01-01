/**
 * Executable specification for a provider that was initializing when its request ended: the next
 * evaluation initializes it again, on the runtime a deployed Worker runs on.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { expect, test } from "vitest";

import { runWorker } from "../../../../test/ended-request.js";

/** Evaluates one flag per request. */
const WORKER = `
	import { createFlags } from "./index.js";

	let starts = 0;
	let flags = createFlags({
		provider: () => ({
			metadata: { name: "slow" },
			async initialize() {
				starts += 1;
				await new Promise((resolve) => setTimeout(resolve, starts === 1 ? 60_000 : 0));
			},
			resolveBoolean: () => ({ value: true }),
		}),
	});

	async function answer() {
		await flags.ready();
		return "ready after " + starts + " starts";
	}

	export default {
		async fetch(request) {
			if (new URL(request.url).pathname !== "/cut") return new Response(await answer());
			answer().catch(() => {});
			return new Response("cut");
		},
	};
`;

test("a provider initializes again after the request that was initializing it ended", async () => {
	await using worker = await runWorker(import.meta.dirname, WORKER);
	await worker.get("/cut");

	expect(await worker.get("/")).toBe("ready after 2 starts");
	expect(await worker.get("/")).toBe("ready after 2 starts");
});
