/**
 * The pool's behaviour, observed once and reported as plain data, so Node's tests, the Bun
 * probe and the browser tests run the same scenarios and each Vitest file states the
 * expectations. Every scenario uses a pool of its own and closes it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { Result } from "@sdxc/result";

import { isFailure } from "@sdxc/result";

import platform from "#platform/worker";

import type { ThreadError } from "./error.js";
import type { Variant } from "./platform/types.js";

import { Pool } from "./pool.js";
import { Progress } from "./progress.js";

/** A result reduced to what the tests compare: the value, or the error's code and cause. */
export type Outcome =
	| { value: unknown }
	| { code: ThreadError.Code; message: string; cause?: { name: string; message: string } };

/** What the threaded scenarios saw. */
export interface Observations {
	variant: Variant;
	threaded: boolean;
	sharedMemory: boolean;
	add: Outcome;
	fail: Outcome;
	missing: Outcome;
	unclonableResult: Outcome;
	unclonableArgs: Outcome;
	transfer: { sentLength: number; outcome: Outcome; first?: number; returned?: number };
	shared: { outcome: Outcome; written: number[]; progress: number[] } | undefined;
	abortQueued: { outcome: Outcome; blocker: Outcome; ms: number };
	abortRunning: { outcome: Outcome; ms: number; replaced: boolean; nextAdd: Outcome };
	preAborted: Outcome;
	crash: { outcome: Outcome; nextAdd: Outcome };
	size: { distinct: number; size: number };
	closed: { running: Outcome; queued: Outcome; after: Outcome };
	backToBack: { succeeded: number; jobs: number };
}

/** Flattens a result for comparison. */
export function outcome(result: Result<unknown, ThreadError>): Outcome {
	if (!isFailure(result)) return { value: result.data };
	let { code, message, cause } = result.error;
	if (!(cause instanceof Error)) return { code, message };
	return { code, message, cause: { name: cause.name, message: cause.message } };
}

/** The value of a successful outcome, for scenarios that compare threads. */
function value(outcomeOf: Outcome): unknown {
	return "value" in outcomeOf ? outcomeOf.value : undefined;
}

/** A transferred buffer's bytes, the input detaching on send. */
async function transfer(pool: Pool, jobs: URL): Promise<Observations["transfer"]> {
	let bytes = new Uint8Array([1, 2, 3, 4]);
	let result = await pool.offload<{ length: number; doubled: Uint8Array }>(
		jobs,
		"double",
		[bytes],
		{
			transfer: [bytes.buffer],
		},
	);
	if (isFailure(result)) return { sentLength: bytes.byteLength, outcome: outcome(result) };
	return {
		sentLength: bytes.byteLength,
		outcome: { value: result.data.length },
		first: result.data.doubled[0],
		returned: result.data.doubled.byteLength,
	};
}

/** Rows a job writes into shared memory, and the progress it reports while writing them. */
async function shared(pool: Pool, jobs: URL): Promise<Observations["shared"]> {
	if (!pool.sharedMemory) return undefined;
	let memory = new SharedArrayBuffer(4 * 4);
	let progress = new Progress<number>();
	let seen: number[] = [];
	let reading = (async () => {
		for await (let row of progress) seen.push(row);
	})();
	let result = await pool.offload(jobs, "rows", [memory, 4], { progress });
	await reading;
	return { outcome: outcome(result), written: [...new Int32Array(memory)], progress: seen };
}

/** A queued job aborted while another holds the only thread. */
async function abortQueued(jobs: URL): Promise<Observations["abortQueued"]> {
	let pool = new Pool({ size: 1 });
	let blocker = pool.offload(jobs, "spin", [150]);
	let controller = new AbortController();
	let start = performance.now();
	let queued = pool.offload(jobs, "add", [1, 1], { signal: controller.signal });
	controller.abort(new Error("Not needed"));
	let aborted = outcome(await queued);
	let ms = performance.now() - start;
	let observed = { outcome: aborted, blocker: outcome(await blocker), ms };
	pool.close();
	return observed;
}

/** A running job aborted: it resolves at once and its thread is replaced. */
async function abortRunning(jobs: URL): Promise<Observations["abortRunning"]> {
	let pool = new Pool({ size: 1 });
	let before = value(outcome(await pool.offload(jobs, "identity")));
	let controller = new AbortController();
	let start = performance.now();
	let running = pool.offload(jobs, "hang", [10_000], { signal: controller.signal });
	setTimeout(() => controller.abort(new Error("Took too long")), 50);
	let aborted = outcome(await running);
	let ms = performance.now() - start;
	let after = value(outcome(await pool.offload(jobs, "identity")));
	let nextAdd = outcome(await pool.offload(jobs, "add", [2, 2]));
	pool.close();
	return { outcome: aborted, ms, replaced: before !== after, nextAdd };
}

/** A thread that dies mid-job, then the pool's next job. */
async function crash(jobs: URL): Promise<Observations["crash"]> {
	let pool = new Pool({ size: 1 });
	let crashed = outcome(await pool.offload(jobs, "crash"));
	let nextAdd = outcome(await pool.offload(jobs, "add", [3, 4]));
	pool.close();
	return { outcome: crashed, nextAdd };
}

/** Concurrent jobs spread over at most `size` threads. */
async function size(jobs: URL): Promise<Observations["size"]> {
	let pool = new Pool({ size: 2 });
	let results = await Promise.all(
		Array.from({ length: 6 }, () => pool.offload(jobs, "identity", [40])),
	);
	let distinct = new Set(results.map((result) => value(outcome(result)))).size;
	pool.close();
	return { distinct, size: pool.size };
}

/** Jobs running and queued when the pool closes, then a job after it. */
async function closed(jobs: URL): Promise<Observations["closed"]> {
	let pool = new Pool({ size: 1 });
	let running = pool.offload(jobs, "hang", [10_000]);
	let queued = pool.offload(jobs, "add", [1, 2]);
	await new Promise((resolve) => setTimeout(resolve, 50));
	pool.close();
	let observed = { running: outcome(await running), queued: outcome(await queued) };
	let after = outcome(await pool.offload(jobs, "add", [5, 5]));
	pool.close();
	return { ...observed, after };
}

/**
 * Thousands of jobs one after another on one thread, each sent as the previous result lands,
 * the pattern in which a thread goes back to waiting for work after every job.
 */
async function backToBack(jobs: URL): Promise<Observations["backToBack"]> {
	let pool = new Pool({ size: 1 });
	let count = 5_000;
	let succeeded = 0;
	for (let index = 0; index < count; index++) {
		let result = await pool.offload<number>(jobs, "add", [index, 1]);
		if (!isFailure(result) && result.data === index + 1) succeeded += 1;
	}
	pool.close();
	return { succeeded, jobs: count };
}

/**
 * Runs every threaded scenario against `jobs`, the URL of `jobs.cases.ts` as the runtime
 * serves it.
 */
export async function observe(jobs: URL): Promise<Observations> {
	let pool = new Pool({ size: 2 });
	let preAborted = AbortSignal.abort(new Error("Already gone"));
	let observations: Observations = {
		variant: platform.variant,
		threaded: pool.threaded,
		sharedMemory: pool.sharedMemory,
		add: outcome(await pool.offload(jobs, "add", [1, 2])),
		fail: outcome(await pool.offload(jobs, "fail", ["Out of range"])),
		missing: outcome(await pool.offload(jobs, "nothing")),
		unclonableResult: outcome(await pool.offload(jobs, "unclonable")),
		unclonableArgs: outcome(await pool.offload(jobs, "add", [() => 1, 2])),
		transfer: await transfer(pool, jobs),
		shared: await shared(pool, jobs),
		preAborted: outcome(await pool.offload(jobs, "add", [1, 1], { signal: preAborted })),
		abortQueued: await abortQueued(jobs),
		abortRunning: await abortRunning(jobs),
		crash: await crash(jobs),
		size: await size(jobs),
		closed: await closed(jobs),
		backToBack: await backToBack(jobs),
	};
	pool.close();
	return observations;
}
