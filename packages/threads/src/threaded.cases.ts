/**
 * The expectations every runtime with threads meets, registered as Vitest tests over one set
 * of observations: Node observes in its own test process, Bun in a child process, a browser in
 * its page. Keeping them in one place holds the variants to the same behaviour.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import { beforeAll, describe, expect, test } from "vitest";

import type { Variant } from "./platform/types.js";
import type { Observations } from "./pool.cases.js";

/**
 * Registers one test per behaviour under `title`, observing once before them.
 *
 * @param observeAll - Runs the scenarios on the runtime under test
 * @param expected - The variant this runtime resolves, and whether it shares memory
 */
export function describeThreaded(
	title: string,
	observeAll: () => Promise<Observations>,
	expected: { variant: Variant; sharedMemory: boolean },
): void {
	describe(title, () => {
		let observed: Observations;

		beforeAll(async () => {
			observed = await observeAll();
		}, 60_000);

		test("runs jobs on threads", () => {
			expect(observed.variant).toBe(expected.variant);
			expect(observed.threaded).toBe(true);
			expect(observed.sharedMemory).toBe(expected.sharedMemory);
			expect(observed.add).toEqual({ value: 3 });
		});

		test("a job that throws is a failed result carrying its error", () => {
			expect(observed.fail).toMatchObject({
				code: "failed",
				cause: { name: "RangeError", message: "Out of range" },
			});
		});

		test("an unmapped task is a failed result naming it", () => {
			expect(observed.missing).toMatchObject({ code: "failed" });
			expect(JSON.stringify(observed.missing)).toContain("unmapped");
		});

		test("a lazily mapped task in a group loads its own file on a thread", () => {
			expect(observed.lazy).toEqual({ value: 42 });
		});

		test("values that cannot cross between threads are failed results", () => {
			expect(observed.unclonableResult).toMatchObject({ code: "failed" });
			expect(observed.unclonableArgs).toMatchObject({ code: "failed" });
		});

		test("transferred buffers move both ways", () => {
			expect(observed.transfer).toEqual({
				sentLength: 0,
				outcome: { value: 4 },
				first: 2,
				returned: 4,
			});
		});

		test("a job writes into shared memory and reports progress while it runs", () => {
			if (!expected.sharedMemory) return expect(observed.shared).toBeUndefined();
			expect(observed.shared).toEqual({
				outcome: { value: 4 },
				written: [1, 2, 3, 4],
				progress: [1, 2, 3, 4],
			});
		});

		test("an aborted signal fails the job before it starts", () => {
			expect(observed.preAborted).toMatchObject({
				code: "aborted",
				cause: { message: "Already gone" },
			});
		});

		test("aborting a queued job drops it without waiting for the busy thread", () => {
			expect(observed.abortQueued.outcome).toMatchObject({
				code: "aborted",
				cause: { message: "Not needed" },
			});
			expect(observed.abortQueued.ms).toBeLessThan(100);
			expect(observed.abortQueued.blocker).toMatchObject({ value: expect.any(Number) });
		});

		test("aborting a running job terminates its thread and replaces it", () => {
			expect(observed.abortRunning.outcome).toMatchObject({
				code: "aborted",
				cause: { message: "Took too long" },
			});
			expect(observed.abortRunning.ms).toBeLessThan(1_000);
			expect(observed.abortRunning.replaced).toBe(true);
			expect(observed.abortRunning.nextAdd).toEqual({ value: 4 });
		});

		test("a crashed thread is a crashed result, and the pool keeps working", () => {
			expect(observed.crash.outcome).toMatchObject({ code: "crashed" });
			expect(observed.crash.nextAdd).toEqual({ value: 7 });
		});

		test("concurrent jobs spread over exactly size threads", () => {
			expect(observed.size).toEqual({ distinct: 2, size: 2 });
		});

		test("closing fails running and queued jobs, and a later job starts threads again", () => {
			expect(observed.closed).toEqual({
				running: expect.objectContaining({ code: "closed" }),
				queued: expect.objectContaining({ code: "closed" }),
				after: { value: 10 },
			});
		});

		test("a thread runs thousands of jobs back to back", () => {
			expect(observed.backToBack).toEqual({ succeeded: 5_000, jobs: 5_000 });
		});
	});
}
