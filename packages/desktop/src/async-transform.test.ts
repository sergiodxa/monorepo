/**
 * The `await` rewrite: what it writes for each kind of pause, and rewritten code executed
 * with the real runtime, where concurrent flows keep their own stores across awaits,
 * rejections, `for await` loops and async generators, as JavaScriptCore needs them to.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { runInThisContext } from "node:vm";

import { isFailure } from "@sdxc/result";
import { afterAll, beforeAll, describe, expect, test } from "vitest";

import { AsyncLocalStorage, installAsyncContext } from "./async-context.js";
import { HELPERS_PRELUDE, transformAsyncContext } from "./async-transform.js";

/** Removes the runtime's patches once the file is done. */
const INSTALL: { undo: () => void } = { undo: () => {} };

beforeAll(() => {
	INSTALL.undo = installAsyncContext();
});

afterAll(() => INSTALL.undo());

/** The rewritten code without the prelude, or the failure's message. */
function rewrite(code: string): string | null {
	let result = transformAsyncContext(code, "test.js");
	if (isFailure(result)) return result.error.message;
	return result.data?.replace(HELPERS_PRELUDE, "") ?? null;
}

/**
 * Rewrites `body` and runs it as an async function of `als` (a storage) and `sleep`, in
 * this realm so the installed runtime applies, the way the server bundle's modules run.
 */
async function execute(body: string): Promise<unknown> {
	let source = `(async function (als, sleep) {${body}\n})`;
	let result = transformAsyncContext(source, "test.js");
	if (isFailure(result)) return result.error;
	let run = runInThisContext(result.data ?? source) as (
		als: AsyncLocalStorage<unknown>,
		sleep: (ms: number) => Promise<void>,
	) => Promise<unknown>;
	let sleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));
	return run(new AsyncLocalStorage(), sleep);
}

describe("transformAsyncContext", () => {
	test("leaves code without await or async yield untouched", () => {
		expect(rewrite("function* g() { yield 1 }\nlet a = 1;")).toBeNull();
		expect(rewrite("let awaited = 1;")).toBeNull();
	});

	test("wraps each await, keeping precedence and parentheses", () => {
		expect(rewrite("async () => -await (x) + await await y")).toBe(
			"async () => -__sdxc_ac.r(__sdxc_ac.c(),await __sdxc_ac.b((x))) + " +
				"__sdxc_ac.r(__sdxc_ac.c(),await __sdxc_ac.b(__sdxc_ac.r(__sdxc_ac.c(),await __sdxc_ac.b(y))))",
		);
	});

	test("wraps top-level await", () => {
		expect(rewrite('const mod = await import("./a.js");')).toBe(
			'const mod = __sdxc_ac.r(__sdxc_ac.c(),await __sdxc_ac.b(import("./a.js")));',
		);
	});

	test("wraps yield only in async generators", () => {
		expect(
			rewrite("async function* g() { let v = yield 1; yield* h(); function* s() { yield 2 } }"),
		).toBe(
			"async function* g() { let v = __sdxc_ac.r(__sdxc_ac.c(),yield 1); " +
				"__sdxc_ac.r(__sdxc_ac.c(),yield* h()); function* s() { yield 2 } }",
		);
	});

	test("restores the frame in every for await iteration and after the loop, labels kept", () => {
		expect(rewrite("async () => { outer: for await (const v of it) use(v); }")).toBe(
			"async () => { {let __sdxc_f1=__sdxc_ac.c();try{outer: for await (const v of it) " +
				"{__sdxc_ac.e(__sdxc_f1);use(v);}}finally{__sdxc_ac.e(__sdxc_f1);}} }",
		);
		expect(rewrite("async () => { for await (const v of it) { use(v); } }")).toBe(
			"async () => { {let __sdxc_f1=__sdxc_ac.c();try{for await (const v of it) " +
				"{__sdxc_ac.e(__sdxc_f1); use(v); }}finally{__sdxc_ac.e(__sdxc_f1);}} }",
		);
	});

	test("keeps offsets right after characters outside the Basic Multilingual Plane", () => {
		expect(rewrite('let s = "🎉"; await x;')).toBe(
			'let s = "🎉"; __sdxc_ac.r(__sdxc_ac.c(),await __sdxc_ac.b(x));',
		);
	});

	test("keeps a hashbang on the first line", () => {
		let result = transformAsyncContext("#!/usr/bin/env node\nawait x;", "bin.js");
		expect(isFailure(result) ? null : result.data?.split("\n")[0]).toBe("#!/usr/bin/env node");
	});

	test("answers a failure for code that does not parse", () => {
		expect(rewrite("await (")).toMatch(/^Cannot parse test\.js/);
	});
});

describe("rewritten code with the runtime", () => {
	test("concurrent flows keep their own stores across awaits in different orders", async () => {
		let seen = await execute(`
			async function flow(id, delays) {
				let found = [];
				for (let ms of delays) {
					await sleep(ms);
					found.push(als.getStore());
					await null;
					found.push(als.getStore());
				}
				return found;
			}
			return Promise.all([
				als.run("a", () => flow("a", [5, 1, 3])),
				als.run("b", () => flow("b", [1, 5, 0])),
			]);
		`);
		expect(seen).toEqual([
			["a", "a", "a", "a", "a", "a"],
			["b", "b", "b", "b", "b", "b"],
		]);
	});

	test("a rejected await resumes in its own store and the error reaches catch", async () => {
		let seen = await execute(`
			async function failing(id) {
				try {
					await sleep(id === "a" ? 4 : 1);
					await Promise.reject(new Error("no " + id));
				} catch (error) {
					return [error.message, als.getStore()];
				}
			}
			return Promise.all([als.run("a", () => failing("a")), als.run("b", () => failing("b"))]);
		`);
		expect(seen).toEqual([
			["no a", "a"],
			["no b", "b"],
		]);
	});

	test("awaits plain values and thenables as before", async () => {
		let seen = await execute(`
			return als.run("t", async () => {
				let plain = await 1;
				let thenable = await { then(resolve) { setTimeout(() => resolve(2), 1); } };
				return [plain, thenable, als.getStore()];
			});
		`);
		expect(seen).toEqual([1, 2, "t"]);
	});

	test("for await loops and async generators keep each side's store", async () => {
		let seen = await execute(`
			async function* numbers() {
				for (let n = 1; n <= 3; n++) {
					await sleep(1);
					yield [n, als.getStore()];
				}
			}
			let source = als.run("producer", () => numbers());
			return als.run("consumer", async () => {
				let found = [];
				for await (let item of source) {
					found.push([...item, als.getStore()]);
					if (item[0] === 2) break;
				}
				found.push(als.getStore());
				return found;
			});
		`);
		expect(seen).toEqual([[1, "consumer", "consumer"], [2, "consumer", "consumer"], "consumer"]);
	});

	test("a for await loop whose body is a single statement keeps its store", async () => {
		let seen = await execute(`
			async function* two() { yield 1; await sleep(1); yield 2; }
			return als.run("single", async () => {
				let found = [];
				for await (let n of two()) found.push([n, als.getStore()]);
				return found;
			});
		`);
		expect(seen).toEqual([
			[1, "single"],
			[2, "single"],
		]);
	});

	test("a generator resumed by next keeps its store and gives the caller's back", async () => {
		let seen = await execute(`
			async function* steps() {
				let first = yield als.getStore();
				yield [first, als.getStore()];
			}
			let generator = als.run("generator", () => {
				let created = steps();
				return created;
			});
			return als.run("caller", async () => {
				let one = await als.run("generator", () => generator.next());
				let afterOne = als.getStore();
				let two = await generator.next("sent");
				return [one.value, afterOne, two.value, als.getStore()];
			});
		`);
		expect(seen).toEqual(["generator", "caller", ["sent", "generator"], "caller"]);
	});

	test("nothing leaks into a task started after the flows finish", async () => {
		let seen = await execute(`
			await als.run("done", async () => { await sleep(1); await null; });
			await sleep(1);
			return als.getStore();
		`);
		expect(seen).toBeUndefined();
	});
});
