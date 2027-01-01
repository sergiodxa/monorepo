/**
 * Executable specification for a docs index that was being built when its
 * request ended: the next search builds it again, on the runtime a deployed Worker runs on.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { expect, test } from "vitest";

import { runWorker } from "../../../../test/ended-request";

/**
 * Searches the docs, whose index a request to `/cut` starts building and leaves behind. The search
 * is a module loaded on first use, as the app's routes load it.
 */
const WORKER = `
	async function search() {
		let { searchDocs } = await import("./docs-search");
		return await searchDocs("slack alerts");
	}

	export default {
		async fetch(request) {
			let found = search();
			if (new URL(request.url).pathname === "/cut") {
				found.catch(() => {});
				return new Response("cut");
			}
			return new Response(JSON.stringify(await found));
		},
	};
`;

test("a search answers after the request that was building the index ended", async () => {
	await using worker = await runWorker(import.meta.dirname, WORKER);
	await worker.get("/cut");

	expect(await worker.get("/")).toContain("Slack");
});
