/**
 * Executable specification for the bootstrap file that was downloading when its request ended: the
 * next lookup downloads it again, on the runtime a deployed Worker runs on.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { setTimeout as sleep } from "node:timers/promises";

import { expect, test } from "vitest";

import { runWorker } from "../../../test/ended-request.js";

/** Reads the bootstrap table once per request, from one instance. */
const WORKER = `
	import { isFailure } from "@sdxc/result";
	import { MemoryCache } from "@sdxc/cache/memory";
	import { Bootstrap } from "./bootstrap.js";

	let bootstrap = new Bootstrap({
		registry: "dns",
		url: "https://data.iana.org/rdap/dns.json",
		cache: new MemoryCache(),
		ttlMs: 60_000,
		request: { userAgent: "ExampleMonitor/1.0", timeoutMs: 5_000, maxBytes: 1_000_000 },
	});

	async function answer() {
		let table = await bootstrap.table();
		return isFailure(table) ? table.error.message : table.data.services.get("com").join();
	}

	export default {
		async fetch(request) {
			if (new URL(request.url).pathname !== "/cut") return new Response(await answer());
			answer().catch(() => {});
			return new Response("cut");
		},
	};
`;

test("the bootstrap file downloads again after the request that was downloading it ended", async () => {
	await using worker = await runWorker(import.meta.dirname, WORKER, {
		async outbound() {
			await sleep(50);
			return Response.json({
				version: "1.0",
				publication: "2026-12-31T00:00:00Z",
				services: [[["com"], ["https://rdap.verisign.com/com/v1/"]]],
			});
		},
	});
	await worker.get("/cut");

	expect(await worker.get("/")).toBe("https://rdap.verisign.com/com/v1/");
	expect(await worker.get("/")).toBe("https://rdap.verisign.com/com/v1/");
});
