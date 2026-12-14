/**
 * The expectations every runtime with threads meets for codec jobs, registered as Vitest tests
 * over one set of observations from `observe.cases.ts`, so Node, Bun and Chromium are held to
 * the same behaviour.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import { beforeAll, describe, expect, test } from "vitest";

import type { Observations } from "./observe.cases.js";

/**
 * Registers one test per behaviour under `title`, observing once before them.
 *
 * @param observeAll - Runs the scenarios on the runtime under test
 */
export function describeThreading(title: string, observeAll: () => Promise<Observations>): void {
	describe(title, () => {
		let seen: Observations;

		beforeAll(async () => {
			seen = await observeAll();
		}, 60_000);

		test("a large decode runs on a thread and gives the pixels it gives inline", () => {
			expect(seen.threaded).toBe(true);
			expect(seen.whole.threaded).toEqual(seen.whole.inline);
			expect(seen.whole.inline).toHaveLength(6);
			expect(seen.whole.onThread).toBe(true);
			expect(seen.whole.inlineHere).toBe(true);
		});

		test("a small decode, or thread: false, stays on the caller's thread", () => {
			expect(seen.small.onThread).toBe(false);
			expect(seen.forcedInline.onThread).toBe(false);
		});

		test("rows stream from a thread as the input arrives, with progress and load", () => {
			expect(seen.streamed.firstBandBeforeEnd).toBe(true);
			expect(seen.streamed.rows).toEqual(seen.whole.inline);
			expect(seen.streamed.progress).toBeGreaterThan(0);
			expect(seen.streamed.loaded).toBe(true);
		});

		test("info() alone pauses after the header, and an abort releases it", () => {
			expect(seen.paused.info).toEqual({ value: true });
			expect(seen.paused.afterAbort).toMatchObject({ code: "aborted", cause: "No pixels wanted" });
		});

		test("aborting a running job ends it at once, and the pool keeps working", () => {
			expect(seen.abortRunning.outcome).toMatchObject({ code: "aborted", cause: "Took too long" });
			expect(seen.abortRunning.ms).toBeLessThan(500);
			expect(seen.abortRunning.next).toEqual({ value: true });
		});

		test("a crashed thread fails the readers as a value, and the pool recovers", () => {
			expect(seen.crash.outcome).toMatchObject({ code: "corrupt" });
			expect(seen.crash.outcome).toHaveProperty("message", expect.stringContaining("crashed"));
			expect(seen.crash.next).toEqual({ value: true });
		});

		test("a codec failure on a thread keeps its format, code and message", () => {
			expect(seen.fail).toEqual({ code: "corrupt", message: "Mode three fails" });
			expect(seen.truncated).toEqual({ code: "truncated", message: "The file ends early" });
			expect(seen.thrown).toMatchObject({
				code: "corrupt",
				message: "The decoder threw",
				cause: expect.stringContaining("Mode four throws"),
			});
		});

		test("a handler a thread cannot import runs inline, then stops trying", () => {
			expect(seen.missing.first).toEqual({ value: true });
			expect(seen.missing.firstOnThread).toBe(false);
			expect(seen.missing.second).toEqual({ value: true });
		});

		test("a handler folded into the caller's file runs inline", () => {
			expect(seen.folded.onThread).toBe(false);
		});

		test("many concurrent decodes all finish with the same pixels", () => {
			expect(seen.concurrent).toEqual({ jobs: 24, equal: 24, onThread: 24 });
		});

		test("an encode on a thread writes the bytes it writes inline, from pixels or a decode", () => {
			expect(seen.encode.inline).toEqual([9, 8, 6, ...seen.whole.inline]);
			expect(seen.encode.threaded).toEqual(seen.encode.inline);
			expect(seen.encode.fromDecode).toEqual(seen.encode.inline);
		});

		test("a pool of the caller's own runs the job, and closing it ends a running one", () => {
			expect(seen.ownPool.value).toEqual({ value: true });
			expect(seen.ownPool.closed).toMatchObject({ code: "aborted" });
		});
	});
}
