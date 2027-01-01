/**
 * Executable specification for a credential that was being read when its request ended: the next
 * request reads it again, on the runtime a deployed Worker runs on.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { expect, test } from "vitest";

import { runWorker } from "../../../../test/ended-request.js";

/** Reads one credential per request. */
const WORKER = `
	import { secretReader } from "./secret.js";

	let reads = 0;
	let read = secretReader(async () => {
		reads += 1;
		await new Promise((resolve) => setTimeout(resolve, reads === 1 ? 60_000 : 0));
		return "token";
	});

	async function answer() {
		return (await read()) + " after " + reads + " reads";
	}

	export default {
		async fetch(request) {
			if (new URL(request.url).pathname !== "/cut") return new Response(await answer());
			answer().catch(() => {});
			return new Response("cut");
		},
	};
`;

test("a credential is read again after the request that was reading it ended", async () => {
	await using worker = await runWorker(import.meta.dirname, WORKER);
	await worker.get("/cut");

	expect(await worker.get("/")).toBe("token after 2 reads");
	expect(await worker.get("/")).toBe("token after 2 reads");
});
