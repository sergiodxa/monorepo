/**
 * Executable specification for a route whose module was loading when its request ended: the next
 * request answers, on the runtime a deployed Worker runs on.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { expect, test } from "vitest";

import { runWorker } from "../../../test/ended-request.js";

/** Maps one route, whose module a request to `/cut` starts loading and leaves behind. */
const WORKER = `
	import { createRouter } from "@remix-run/fetch-router";
	import { lazy } from "./lazy.js";

	let loads = 0;
	let router = createRouter();
	router.get("/page", lazy(async () => {
		loads += 1;
		await new Promise((resolve) => setTimeout(resolve, loads === 1 ? 60_000 : 0));
		return { default: () => new Response("page after " + loads + " loads") };
	}));

	export default {
		async fetch(request) {
			if (new URL(request.url).pathname !== "/cut") return router.fetch(request);
			router.fetch(new Request(new URL("/page", request.url))).catch(() => {});
			return new Response("cut");
		},
	};
`;

test("a route answers after the request that was loading its module ended", async () => {
	await using worker = await runWorker(import.meta.dirname, WORKER);
	await worker.get("/cut");

	expect(await worker.get("/page")).toBe("page after 2 loads");
	expect(await worker.get("/page")).toBe("page after 2 loads");
});
