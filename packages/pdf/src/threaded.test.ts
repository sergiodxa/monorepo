/**
 * Runs the image, format, fuzz and document suites again with every document sending its image
 * work to a thread, so each behaviour those suites hold inline holds on a thread too; then
 * compares threaded and inline documents on Node, and under Bun in a child process.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import { execFile } from "node:child_process";
import { promisify } from "node:util";

import { vi } from "vitest";

import type * as Document from "./pdf.js";
import type { Observations } from "./threaded.cases.js";

import { describeThreadedPDF } from "./threaded-expectations.cases.js";
import { observe } from "./threaded.cases.js";

vi.doMock("./pdf.js", async (importOriginal) => {
	let actual = await importOriginal<typeof Document>();
	/** A document whose images go to the shared pool unless a test says otherwise. */
	class ThreadedPDF extends actual.PDF {
		/** @param options - The test's options, over `thread: true`. */
		constructor(options: Document.PDF.Options = {}) {
			super({ thread: true, ...options });
		}
	}
	return { PDF: ThreadedPDF };
});

await import("./image.test.js");
await import("./image-formats.test.js");
await import("./image-fuzz.test.js");
await import("./pdf.test.js");

/** Runs the threaded scenarios under Bun and parses what it saw. */
async function observeInBun(): Promise<Observations> {
	let probe = new URL("./threaded.bun.probe.ts", import.meta.url).pathname;
	let { stdout } = await promisify(execFile)("bun", [probe], { timeout: 120_000 });
	return JSON.parse(stdout) as Observations;
}

describeThreadedPDF("pdf on threads in Node", observe);
describeThreadedPDF("pdf on threads in Bun", observeInBun);
