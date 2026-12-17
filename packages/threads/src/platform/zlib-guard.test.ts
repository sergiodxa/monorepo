/**
 * An abort never lands between a zlib handle's creation and its initialization, which kills the
 * process on Node before 26.15.1. The tests hold that window open with a slow constructor: one
 * checks the lock on any Node, the other aborts tasks through the pool and expects to survive.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import { execFile } from "node:child_process";
import { join } from "node:path";
import { promisify } from "node:util";
import { Worker } from "node:worker_threads";

import { describe, expect, test } from "vitest";

import { holdZlib, needsZlibGuard, ZLIB_GUARD } from "./zlib-guard.js";

/** The script the second test runs in a process of its own, which a failure would abort. */
const PROBE = join(import.meta.dirname, "zlib-guard.probe.ts");

/**
 * Makes every inflate handle take 20 ms between its creation and its initialization, calling
 * `created` and `initialized` around them.
 */
const SLOW_HANDLES = `
process.noDeprecation = true;
let slow = (created, initialized) => {
	let binding = process.binding("zlib");
	let Native = binding.Zlib;
	let { init } = Native.prototype;
	Native.prototype.init = function (...args) {
		init.apply(this, args);
		initialized();
	};
	binding.Zlib = function (...args) {
		let handle = new Native(...args);
		created();
		for (let end = performance.now() + 20; performance.now() < end; );
		return handle;
	};
	binding.Zlib.prototype = Native.prototype;
};
`;

/** Lets plain Node run the package's TypeScript sources, whose imports name `.js` files. */
const TS_SOURCES = `
import { registerHooks } from "node:module";
registerHooks({
	resolve(specifier, context, next) {
		try {
			return next(specifier, context);
		} catch (error) {
			if (error?.code !== "ERR_MODULE_NOT_FOUND" || !specifier.endsWith(".js")) throw error;
			return next(specifier.slice(0, -3) + ".ts", context);
		}
	},
});
`;

/** Source text as a module URL `--import` takes. */
function moduleURL(source: string): string {
	return `data:text/javascript,${encodeURIComponent(source)}`;
}

describe("stopping a thread while it builds a zlib handle", () => {
	test("waits for the handle, and no other is built after", async () => {
		let guard = new Int32Array(new SharedArrayBuffer(4));
		let counts = new Int32Array(new SharedArrayBuffer(8));
		let source = `
			let { guard, counts } = require("node:worker_threads").workerData;
			${SLOW_HANDLES}
			slow(
				() => { Atomics.add(counts, 0, 1); Atomics.notify(counts, 0); },
				() => Atomics.add(counts, 1, 1),
			);
			${ZLIB_GUARD}
			let { deflateSync } = require("node:zlib");
			for (;;) deflateSync("text");
		`;
		let worker = new Worker(source, { eval: true, workerData: { guard, counts } });
		await new Promise((resolve) => worker.once("online", resolve));
		Atomics.wait(counts, 0, 0, 5_000);

		holdZlib(guard);
		let created = Atomics.load(counts, 0);

		expect(created).toBeGreaterThan(0);
		expect(Atomics.load(counts, 1)).toBe(created);
		await new Promise((resolve) => setTimeout(resolve, 60));
		expect(Atomics.load(counts, 0)).toBe(created);
		await worker.terminate();
	});

	test("the process survives aborting tasks that decompress, and exiting while one runs", async () => {
		let slow = moduleURL(`${SLOW_HANDLES} slow(() => undefined, () => undefined);`);
		let { stdout } = await promisify(execFile)(
			process.execPath,
			["--import", moduleURL(TS_SOURCES), "--import", slow, PROBE],
			{ timeout: 20_000 },
		);

		expect(JSON.parse(stdout)).toEqual(Array.from({ length: 5 }, () => "aborted"));
	});
});

describe(needsZlibGuard, () => {
	test.each(["20.19.0", "22.24.0", "24.24.0", "25.9.0", "26.0.0", "26.15.0"])(
		"guards Node %s",
		(node) => {
			expect(needsZlibGuard({ node })).toBe(true);
		},
	);

	test.each(["26.15.1", "26.16.0", "27.0.0"])("leaves Node %s alone", (node) => {
		expect(needsZlibGuard({ node })).toBe(false);
	});

	test("leaves Bun alone, whatever Node version it reports", () => {
		expect(needsZlibGuard({ node: "24.3.0", bun: "1.4.5" })).toBe(false);
	});
});
