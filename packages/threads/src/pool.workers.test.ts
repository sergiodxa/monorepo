import { describe, expect, test } from "vitest";

/**
 * The runner inside workerd, which has no threads: the `workerd` condition selects the inline
 * variant, so a task's handler runs on the request's thread, with the same results, failures,
 * progress and abort codes a thread would give, and a lazy handler loads through its `import()`.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import platform from "#platform/worker";

import contract from "./cases/contract.cases.js";
import * as handlers from "./cases/handlers.cases.js";
import { outcome } from "./pool.cases.js";

import { createThreads, lazy, Pool, Progress } from "./index.js";

/** A runner on a fresh pool, with the tasks these tests offload. */
function runner() {
	return createThreads({ tasks: contract, pool: new Pool() })
		.map(contract.add, handlers.add)
		.map(contract.fail, handlers.fail)
		.map(contract.rows, handlers.rows)
		.map(contract.hang, handlers.hang)
		.map(
			contract.math.multiply,
			lazy(() => import("./cases/multiply.cases.js")),
		);
}

describe("Threads on workerd", () => {
	test("runs tasks inline, loading lazy handlers through their import", async () => {
		expect(platform.variant).toBe("inline");
		let threads = runner();
		expect(threads.pool.threaded).toBe(false);
		expect(outcome(await threads.offload(contract.add, { args: [1, 2] }))).toEqual({ value: 3 });
		expect(outcome(await threads.offload(contract.math.multiply, { args: [6, 7] }))).toEqual({
			value: 42,
		});
	});

	test("a throw or an unmapped task is a failed result", async () => {
		let threads = runner();
		expect(outcome(await threads.offload(contract.fail, { args: ["Out of range"] }))).toMatchObject(
			{
				code: "failed",
				cause: { name: "RangeError", message: "Out of range" },
			},
		);
		expect(outcome(await threads.offload(contract.unmapped))).toMatchObject({ code: "failed" });
	});

	test("progress reaches the caller and ends with the task", async () => {
		let progress = new Progress<number>();
		let memory = new SharedArrayBuffer(12);
		let result = runner().offload(contract.rows, { args: [memory, 3], progress });
		let seen: number[] = [];
		for await (let row of progress) seen.push(row);
		expect(outcome(await result)).toEqual({ value: 3 });
		expect(seen).toEqual([1, 2, 3]);
	});

	test("an abort resolves at once and aborts the thread's signal", async () => {
		let controller = new AbortController();
		let running = runner().offload(contract.hang, { args: [10_000], signal: controller.signal });
		setTimeout(() => controller.abort(new Error("Took too long")), 10);
		expect(outcome(await running)).toMatchObject({
			code: "aborted",
			cause: { message: "Took too long" },
		});
		let preAborted = AbortSignal.abort(new Error("Already gone"));
		expect(
			outcome(await runner().offload(contract.add, { args: [1, 1], signal: preAborted })),
		).toMatchObject({ code: "aborted" });
	});
});
