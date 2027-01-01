/**
 * Executable specification for a load whose request ended before it finished, on the runtime a
 * deployed Worker runs on.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { expect, test } from "vitest";

import { runWorker } from "../../../test/ended-request.js";

/** Shares one value, whose first load a request to `/cut` starts and leaves behind. */
const WORKER = `
	import { loadOnce } from "./index.js";

	let loads = 0;
	let value = loadOnce(async () => {
		loads += 1;
		await new Promise((resolve) => setTimeout(resolve, loads === 1 ? 60_000 : 0));
		return "loaded";
	});

	export default {
		async fetch(request) {
			let { pathname } = new URL(request.url);
			if (pathname === "/cut") {
				value().catch(() => {});
				return new Response("cut");
			}
			let waiting = pathname === "/together" ? [value(), value(), value()] : [value()];
			return new Response((await Promise.all(waiting)).join() + " after " + loads + " loads");
		},
	};
`;

test("the next request loads again and keeps the value", async () => {
	await using worker = await runWorker(import.meta.dirname, WORKER);
	await worker.get("/cut");

	expect(await worker.get("/")).toBe("loaded after 2 loads");
	expect(await worker.get("/")).toBe("loaded after 2 loads");
});

test("callers that find the lost load together share the new one", async () => {
	await using worker = await runWorker(import.meta.dirname, WORKER);
	await worker.get("/cut");

	expect(await worker.get("/together")).toBe("loaded,loaded,loaded after 2 loads");
});
