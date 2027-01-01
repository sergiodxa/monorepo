/**
 * Executable specification for generated documents that were loading when their
 * request ended: the next request loads them again, on the runtime a deployed Worker runs on.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { expect, test } from "vitest";

import { runWorker } from "../../../../../test/ended-request";

/**
 * Reads each thing shared between requests, which the same path ending in `/cut` leaves behind. The
 * reader is a module loaded on first use, as the app's routes load it.
 */
const WORKER = `
	let reads = {
		tree: async ({ readTree }) => (await readTree()).files.length,
		commits: async ({ commitsBySha }) => (await commitsBySha()).size,
		lines: async ({ readTree, readHistory, fileLinesAt }) => {
			let [{ files }, { commits }] = await Promise.all([readTree(), readHistory()]);
			return (await fileLinesAt(commits[0].sha, files[0].path)).length;
		},
	};

	export default {
		async fetch(request) {
			let [, name, cut] = new URL(request.url).pathname.split("/");
			let read = import("./source").then((source) => reads[name](source));
			if (cut === undefined) return new Response(String((await read) > 0));
			read.catch(() => {});
			return new Response("cut");
		},
	};
`;

test.each(["tree", "commits", "lines"])(
	"%s is read again after the request that was reading it ended",
	async (name) => {
		await using worker = await runWorker(import.meta.dirname, WORKER);
		await worker.get(`/${name}/cut`);

		expect(await worker.get(`/${name}`)).toBe("true");
	},
);
