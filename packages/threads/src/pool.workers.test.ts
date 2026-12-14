import { describe, expect, test } from "vitest";

/**
 * The pool inside workerd, which has no threads: the `workerd` condition selects the inline
 * variant, so jobs import their module and run on the request's thread, with the same results,
 * failures, progress and abort codes as a thread would give.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import platform from "#platform/worker";

import { outcome } from "./pool.cases.js";

import { Pool, Progress } from "./index.js";

/** The job module, loaded the way a Worker bundle would include it. */
function load(): Promise<object> {
	return import("./jobs.cases.js");
}

/** The URL `offload` names; inline runs import it only when no `load` is given. */
const JOBS = new URL("./jobs.cases.ts", import.meta.url);

describe("Pool on workerd", () => {
	test("runs jobs inline", async () => {
		expect(platform.variant).toBe("inline");
		let pool = new Pool();
		expect(pool.threaded).toBe(false);
		expect(outcome(await pool.offload(JOBS, "add", [1, 2], { load }))).toEqual({ value: 3 });
	});

	test("a throw or a missing export is a failed result", async () => {
		let pool = new Pool();
		expect(outcome(await pool.offload(JOBS, "fail", ["Out of range"], { load }))).toMatchObject({
			code: "failed",
			cause: { name: "RangeError", message: "Out of range" },
		});
		expect(outcome(await pool.offload(JOBS, "nothing", [], { load }))).toMatchObject({
			code: "failed",
		});
	});

	test("progress reaches the caller and ends with the job", async () => {
		let progress = new Progress<number>();
		let memory = new SharedArrayBuffer(12);
		let result = new Pool().offload(JOBS, "rows", [memory, 3], { load, progress });
		let seen: number[] = [];
		for await (let row of progress) seen.push(row);
		expect(outcome(await result)).toEqual({ value: 3 });
		expect(seen).toEqual([1, 2, 3]);
	});

	test("an abort resolves at once and aborts the job's signal", async () => {
		let controller = new AbortController();
		let running = new Pool().offload(JOBS, "hang", [10_000], { load, signal: controller.signal });
		setTimeout(() => controller.abort(new Error("Took too long")), 10);
		expect(outcome(await running)).toMatchObject({
			code: "aborted",
			cause: { message: "Took too long" },
		});
		let preAborted = AbortSignal.abort(new Error("Already gone"));
		expect(
			outcome(await new Pool().offload(JOBS, "add", [1, 1], { load, signal: preAborted })),
		).toMatchObject({
			code: "aborted",
		});
	});
});
