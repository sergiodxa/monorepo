/**
 * Executable specification for a tool whose module was loading when its request ended: the next
 * request gets the tool, on the runtime a deployed Worker runs on.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { expect, test } from "vitest";

import { runWorker } from "../../../test/ended-request.js";

/** Resolves one lazy binding per request. */
const WORKER = `
	import { lazy, once } from "./lazy.js";

	let loads = 0;
	let resolve = once(lazy(async () => {
		loads += 1;
		await new Promise((resolve) => setTimeout(resolve, loads === 1 ? 60_000 : 0));
		return { default: "tool" };
	}));

	async function answer() {
		return (await resolve()) + " after " + loads + " loads";
	}

	export default {
		async fetch(request) {
			if (new URL(request.url).pathname !== "/cut") return new Response(await answer());
			answer().catch(() => {});
			return new Response("cut");
		},
	};
`;

test("a tool loads again after the request that was loading it ended", async () => {
	await using worker = await runWorker(import.meta.dirname, WORKER);
	await worker.get("/cut");

	expect(await worker.get("/")).toBe("tool after 2 loads");
	expect(await worker.get("/")).toBe("tool after 2 loads");
});
