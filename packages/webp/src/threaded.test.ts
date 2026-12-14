/**
 * Runs the decode, encode, streaming, pixel-limit, fuzz and metadata suites again with every
 * `decode` and `encode` forced onto a thread, so each behaviour those suites hold inline holds
 * on a thread too; then compares threaded and inline jobs under Bun, in a child process.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import { execFile } from "node:child_process";
import { promisify } from "node:util";

import { vi } from "vitest";

import type * as Decode from "./decode.js";
import type * as Encode from "./encode.js";
import type { Observations } from "./threaded.cases.js";

import { describeThreadedWebP } from "./threaded-expectations.cases.js";

vi.doMock("./decode.js", async (importOriginal) => {
	let actual = await importOriginal<typeof Decode>();
	return {
		decode: ((input, options) =>
			actual.decode(input, { thread: true, ...options })) satisfies typeof actual.decode,
	};
});

vi.doMock("./encode.js", async (importOriginal) => {
	let actual = await importOriginal<typeof Encode>();
	return {
		encode: ((input, options) =>
			actual.encode(input, { thread: true, ...options })) satisfies typeof actual.encode,
	};
});

await import("./decode.test.js");
await import("./encode.test.js");
await import("./stream.test.js");
await import("./max-pixels.test.js");
await import("./fuzz.test.js");
await import("./metadata.test.js");

/** Runs the threaded scenarios under Bun and parses what it saw. */
async function observeInBun(): Promise<Observations> {
	let probe = new URL("./threaded.bun.probe.ts", import.meta.url).pathname;
	let { stdout } = await promisify(execFile)("bun", [probe], { timeout: 60_000 });
	return JSON.parse(stdout) as Observations;
}

describeThreadedWebP("webp on threads in Bun", observeInBun);
