/**
 * Executable specification for pages that were loading when their request
 * ended: the next question loads them again, on the runtime a deployed Worker runs on.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { expect, test } from "vitest";

import { runWorker } from "../../../../test/ended-request.js";

/** Asks one wiki for an article, whose first load a request to `/cut` starts and leaves behind. */
const WORKER = `
	import { fromPages } from "./from-pages.js";

	let caves = {
		slug: "caves",
		language: "en",
		title: "Caves",
		body: "",
		categories: [],
		aliases: [],
		spoiler: false,
	};
	let loads = 0;
	let source = fromPages(
		async () => {
			loads += 1;
			await new Promise((resolve) => setTimeout(resolve, loads === 1 ? 60_000 : 0));
			return [caves];
		},
		{ language: "en" },
	);

	export default {
		async fetch(request) {
			let found = source.pages.find("caves", "en");
			if (new URL(request.url).pathname === "/cut") return new Response("cut");
			let { status, data } = await found;
			return new Response([status, data?.title, loads].join(" "));
		},
	};
`;

test("pages load again after the request that was loading them ended", async () => {
	await using worker = await runWorker(import.meta.dirname, WORKER);
	await worker.get("/cut");

	expect(await worker.get("/")).toBe("success Caves 2");
	expect(await worker.get("/")).toBe("success Caves 2");
});
