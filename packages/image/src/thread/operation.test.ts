/**
 * Image operations on threads: the resize, filter and quantize suites run again with every
 * call forced onto a thread, so each behaviour they hold inline holds there too; then the
 * threaded scenarios run on Node and, in a child process, on Bun.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import { execFile } from "node:child_process";
import { promisify } from "node:util";

import { vi } from "vitest";

import type * as Resize from "../resize/index.js";
import type * as Offloaded from "../transform/offloaded.js";

import type { Observations } from "./operation.cases.js";

import { describeOperations } from "./operation-expectations.cases.js";
import { observe } from "./operation.cases.js";

vi.doMock("../resize/index.js", async (importOriginal) => {
	let actual = await importOriginal<typeof Resize>();
	return {
		...actual,
		resize: ((source, options) =>
			actual.resize(source, { thread: true, ...options })) satisfies typeof actual.resize,
	};
});

vi.doMock("../transform/offloaded.js", async (importOriginal) => {
	let actual = await importOriginal<typeof Offloaded>();
	return {
		blur: ((source, options) =>
			actual.blur(source, { thread: true, ...options })) satisfies typeof actual.blur,
		sharpen: ((source, options) =>
			actual.sharpen(source, { thread: true, ...options })) satisfies typeof actual.sharpen,
		quantize: ((source, options) =>
			actual.quantize(source, { thread: true, ...options })) satisfies typeof actual.quantize,
	};
});

await import("../resize/resize.test.js");
await import("../transform/filters.test.js");
await import("../transform/quantize.test.js");
await import("../transform/transform.test.js");

/** Runs the threaded scenarios under Bun and parses what it saw. */
async function observeInBun(): Promise<Observations> {
	let probe = new URL("./operation.bun.probe.ts", import.meta.url).pathname;
	let { stdout } = await promisify(execFile)("bun", [probe], { timeout: 60_000 });
	return JSON.parse(stdout) as Observations;
}

describeOperations("image operations on threads in Node", observe);
describeOperations("image operations on threads in Bun", observeInBun);
