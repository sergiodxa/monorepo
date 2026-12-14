/**
 * Tests for the suite a package declares: `defineCase` builds its input only when prepared, and
 * `verifyTask` disqualifies a library that throws or answers differently from the first one.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import { describe, expect, test } from "vitest";

import type { Suite, Task } from "./suite.js";

import { defineCase, verifyTask } from "./suite.js";

describe("defineCase", () => {
	test("lists the libraries without their work and binds each to the input when prepared", async () => {
		let built = 0;
		let benchCase = defineCase({
			name: "double",
			input: () => {
				built++;
				return 21;
			},
			libraries: [
				{ name: "ours", package: "ours", run: (input) => input * 2 },
				{ name: "native", native: true, measure: async (input) => [input] },
			],
		});
		expect(built).toBe(0);
		expect(benchCase.libraries).toEqual([
			{ name: "ours", package: "ours" },
			{ name: "native", native: true },
		]);
		let tasks = await benchCase.prepare();
		expect(built).toBe(1);
		expect(tasks?.[0]?.run?.()).toBe(42);
		expect(await tasks?.[1]?.measure?.({ warmupMs: 0, timeMs: 0, minSamples: 1 })).toEqual([21]);
	});

	test("drops the case when its input is unavailable", async () => {
		let benchCase = defineCase({
			name: "fixture",
			input: () => undefined,
			libraries: [{ name: "ours", run: () => 1 }],
		});
		expect(await benchCase.prepare()).toBeUndefined();
	});
});

describe("verifyTask", () => {
	let suite: Suite = {
		layout: "tables",
		cases: [],
		verify: (output, reference) => (output === reference ? undefined : "differs"),
	};
	let reference: Task = { library: "ours", run: () => 2 };

	test("passes the output of a task that matches the reference", async () => {
		expect(await verifyTask(suite, { library: "theirs", run: () => 2 }, reference)).toEqual({
			output: 2,
		});
	});

	test("answers the suite's verdict for a differing output", async () => {
		expect(await verifyTask(suite, { library: "theirs", run: () => 3 }, reference)).toEqual({
			verdict: "differs",
		});
	});

	test("disqualifies a task that throws", async () => {
		let throwing: Task = {
			library: "theirs",
			run: () => {
				throw new Error("unsupported");
			},
		};
		expect(await verifyTask(suite, throwing, reference)).toEqual({ verdict: "fails" });
	});

	test("passes a task timed outside JavaScript", async () => {
		expect(await verifyTask(suite, { library: "native" }, reference)).toEqual({
			output: undefined,
		});
	});
});
