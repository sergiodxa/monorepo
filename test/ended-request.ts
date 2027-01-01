/**
 * Runs a small Worker on plain `workerd`, so a test can end one request while the work it started is
 * still going and ask a second request for the same work. The Workers test pool keeps promises alive
 * across requests, so what a deployed Worker does in that case is only visible here.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { createRequire } from "node:module";
import { join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

import { build } from "vite";

/** The address every request of a test is made to. */
const ORIGIN = "http://worker.test";

/** The id the Worker's source is bundled under. */
const ENTRY_ID = "ended-request-entry";

/** The date the apps of this repository deploy with. */
const COMPATIBILITY_DATE = "2026-09-02";

/** The part of Miniflare a test needs. */
interface Miniflare {
	dispatchFetch(url: string): Promise<{ text(): Promise<string> }>;
	dispose(): Promise<void>;
}

/** What Miniflare's module exports for this helper. */
interface MiniflareModule {
	Miniflare: new (options: unknown) => Miniflare;
	convertV4MiniflareOptions: (options: unknown) => unknown;
}

/** What a test decides about its Worker beyond the source. */
export interface RunWorkerOptions {
	/** Answers every `fetch` the Worker makes, in place of the network. */
	outbound?: (request: Request) => Response | Promise<Response>;
}

/** A running Worker, stopped when its `await using` scope ends. */
export interface RunningWorker extends AsyncDisposable {
	/**
	 * Makes one request, and answers its body once the request has ended.
	 *
	 * @param path The path to ask for, like `/cut`.
	 */
	get(path: string): Promise<string>;
}

/** Loads the Miniflare the Workers test pool is pinned to, so both run one `workerd`. */
async function loadMiniflare(): Promise<MiniflareModule> {
	let pool = fileURLToPath(import.meta.resolve("@cloudflare/vitest-plugin"));
	let path = createRequire(pool).resolve("miniflare");
	return (await import(/* @vite-ignore */ pathToFileURL(path).href)) as MiniflareModule;
}

/**
 * Bundles `source` and serves it. Its imports resolve from `directory`, with the aliases of the
 * nearest tsconfig, and a dynamic `import()` stays a module of its own, loaded by the request that
 * reaches it.
 *
 * @param directory Where relative imports resolve from, usually `import.meta.dirname`.
 * @param source An ES module whose default export has a `fetch` handler.
 * @param options What answers the Worker's own requests.
 * @example await using worker = await runWorker(import.meta.dirname, `export default { fetch }`);
 */
export async function runWorker(
	directory: string,
	source: string,
	options: RunWorkerOptions = {},
): Promise<RunningWorker> {
	let entry = join(directory, `${ENTRY_ID}.js`);
	let built = await build({
		configFile: false,
		logLevel: "silent",
		root: directory,
		resolve: {
			conditions: ["workerd", "worker", "module", "import", "default"],
			tsconfigPaths: true,
		},
		ssr: { noExternal: true, target: "webworker", resolve: { mainFields: ["module", "main"] } },
		plugins: [
			{
				name: ENTRY_ID,
				enforce: "pre",
				resolveId: (id) => (id === entry ? entry : undefined),
				load: (id) => (id === entry ? source : undefined),
			},
		],
		build: {
			ssr: entry,
			write: false,
			minify: false,
			target: "esnext",
			rolldownOptions: {
				external: [/^cloudflare:/, /^node:/],
				output: {
					codeSplitting: true,
					entryFileNames: "index.js",
					chunkFileNames: "[name]-[hash].js",
				},
			},
		},
	});
	if (!("output" in built) && !Array.isArray(built)) throw new Error("The Worker did not build");

	let chunks = [built].flat().flatMap((result) => result.output);
	let modules = chunks
		.filter((chunk) => chunk.type === "chunk")
		.sort((a, b) => Number(b.isEntry) - Number(a.isEntry))
		.map((chunk) => ({ type: "ESModule", path: chunk.fileName, contents: chunk.code }));

	let { Miniflare, convertV4MiniflareOptions } = await loadMiniflare();
	let miniflare = new Miniflare(
		convertV4MiniflareOptions({
			modules,
			compatibilityDate: COMPATIBILITY_DATE,
			compatibilityFlags: ["nodejs_compat"],
			...(options.outbound && { outboundService: options.outbound }),
		}),
	);

	return {
		async get(path) {
			let response = await miniflare.dispatchFetch(new URL(path, ORIGIN).href);
			return await response.text();
		},
		async [Symbol.asyncDispose]() {
			await miniflare.dispose();
		},
	};
}
