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
import type { Threads } from "./threads.js";

import contract from "./cases/contract.cases.js";
import * as handlers from "./cases/handlers.cases.js";
import { Pool } from "./pool.js";
import { Progress } from "./progress.js";
import { lazy } from "./task.js";
import { createThreads } from "./threads.js";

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
	lazy: Outcome;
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

/**
 * A runner over `pool` with every test task mapped: most eagerly from one file, and
 * `math.multiply` lazily from a file of its own. `unmapped` stays unmapped.
 */
function runner(pool: Pool): Threads<typeof contract> {
	return createThreads({ tasks: contract, pool })
		.map(contract.add, handlers.add)
		.map(contract.identity, handlers.identity)
		.map(contract.spin, handlers.spin)
		.map(contract.hang, handlers.hang)
		.map(contract.fail, handlers.fail)
		.map(contract.crash, handlers.crash)
		.map(contract.unclonable, handlers.unclonable)
		.map(contract.double, handlers.double)
		.map(contract.rows, handlers.rows)
		.map(
			contract.math.multiply,
			lazy(() => import("./cases/multiply.cases.js")),
		);
}

/** A transferred buffer's bytes, the input detaching on send. */
async function transfer(threads: Threads<typeof contract>): Promise<Observations["transfer"]> {
	let bytes = new Uint8Array([1, 2, 3, 4]);
	let result = await threads.offload(contract.double, { args: [bytes], transfer: [bytes.buffer] });
	if (isFailure(result)) return { sentLength: bytes.byteLength, outcome: outcome(result) };
	return {
		sentLength: bytes.byteLength,
		outcome: { value: result.data.length },
		first: result.data.doubled[0],
		returned: result.data.doubled.byteLength,
	};
}

/** Rows a job writes into shared memory, and the progress it reports while writing them. */
async function shared(threads: Threads<typeof contract>): Promise<Observations["shared"]> {
	if (!threads.pool.sharedMemory) return undefined;
	let memory = new SharedArrayBuffer(4 * 4);
	let progress = new Progress<number>();
	let seen: number[] = [];
	let reading = (async () => {
		for await (let row of progress) seen.push(row);
	})();
	let result = await threads.offload(contract.rows, { args: [memory, 4], progress });
	await reading;
	return { outcome: outcome(result), written: [...new Int32Array(memory)], progress: seen };
}

/** A queued job aborted while another holds the only thread. */
async function abortQueued(): Promise<Observations["abortQueued"]> {
	let pool = new Pool({ size: 1 });
	let threads = runner(pool);
	let blocker = threads.offload(contract.spin, { args: [150] });
	let controller = new AbortController();
	let start = performance.now();
	let queued = threads.offload(contract.add, { args: [1, 1], signal: controller.signal });
	controller.abort(new Error("Not needed"));
	let aborted = outcome(await queued);
	let ms = performance.now() - start;
	let observed = { outcome: aborted, blocker: outcome(await blocker), ms };
	pool.close();
	return observed;
}

/** A running job aborted: it resolves at once and its thread is replaced. */
async function abortRunning(): Promise<Observations["abortRunning"]> {
	let pool = new Pool({ size: 1 });
	let threads = runner(pool);
	let before = value(outcome(await threads.offload(contract.identity)));
	let controller = new AbortController();
	let start = performance.now();
	let running = threads.offload(contract.hang, { args: [10_000], signal: controller.signal });
	setTimeout(() => controller.abort(new Error("Took too long")), 50);
	let aborted = outcome(await running);
	let ms = performance.now() - start;
	let after = value(outcome(await threads.offload(contract.identity)));
	let nextAdd = outcome(await threads.offload(contract.add, { args: [2, 2] }));
	pool.close();
	return { outcome: aborted, ms, replaced: before !== after, nextAdd };
}

/** A thread that dies mid-job, then the pool's next job. */
async function crash(): Promise<Observations["crash"]> {
	let pool = new Pool({ size: 1 });
	let threads = runner(pool);
	let crashed = outcome(await threads.offload(contract.crash));
	let nextAdd = outcome(await threads.offload(contract.add, { args: [3, 4] }));
	pool.close();
	return { outcome: crashed, nextAdd };
}

/** Concurrent jobs spread over at most `size` threads. */
async function size(): Promise<Observations["size"]> {
	let pool = new Pool({ size: 2 });
	let threads = runner(pool);
	let results = await Promise.all(
		Array.from({ length: 6 }, () => threads.offload(contract.identity, { args: [40] })),
	);
	let distinct = new Set(results.map((result) => value(outcome(result)))).size;
	pool.close();
	return { distinct, size: pool.size };
}

/** Jobs running and queued when the pool closes, then a job after it. */
async function closed(): Promise<Observations["closed"]> {
	let pool = new Pool({ size: 1 });
	let threads = runner(pool);
	let running = threads.offload(contract.hang, { args: [10_000] });
	let queued = threads.offload(contract.add, { args: [1, 2] });
	await new Promise((resolve) => setTimeout(resolve, 50));
	pool.close();
	let observed = { running: outcome(await running), queued: outcome(await queued) };
	let after = outcome(await threads.offload(contract.add, { args: [5, 5] }));
	pool.close();
	return { ...observed, after };
}

/**
 * Thousands of jobs one after another on one thread, each sent as the previous result lands,
 * the pattern in which a thread goes back to waiting for work after every job.
 */
async function backToBack(): Promise<Observations["backToBack"]> {
	let pool = new Pool({ size: 1 });
	let threads = runner(pool);
	let count = 5_000;
	let succeeded = 0;
	for (let index = 0; index < count; index++) {
		let result = await threads.offload(contract.add, { args: [index, 1] });
		if (!isFailure(result) && result.data === index + 1) succeeded += 1;
	}
	pool.close();
	return { succeeded, jobs: count };
}

/** Runs every threaded scenario, each on a pool of its own beside a shared one. */
export async function observe(): Promise<Observations> {
	let pool = new Pool({ size: 2 });
	let threads = runner(pool);
	let preAborted = AbortSignal.abort(new Error("Already gone"));
	let observations: Observations = {
		variant: platform.variant,
		threaded: pool.threaded,
		sharedMemory: pool.sharedMemory,
		add: outcome(await threads.offload(contract.add, { args: [1, 2] })),
		fail: outcome(await threads.offload(contract.fail, { args: ["Out of range"] })),
		missing: outcome(await threads.offload(contract.unmapped)),
		lazy: outcome(await threads.offload(contract.math.multiply, { args: [6, 7] })),
		unclonableResult: outcome(await threads.offload(contract.unclonable)),
		unclonableArgs: outcome(
			await threads.offload(contract.add, { args: [(() => 1) as unknown as number, 2] }),
		),
		transfer: await transfer(threads),
		shared: await shared(threads),
		preAborted: outcome(await threads.offload(contract.add, { args: [1, 1], signal: preAborted })),
		abortQueued: await abortQueued(),
		abortRunning: await abortRunning(),
		crash: await crash(),
		size: await size(),
		closed: await closed(),
		backToBack: await backToBack(),
	};
	pool.close();
	return observations;
}
