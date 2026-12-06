/**
 * Tests for the process wrappers: arguments cross as an array, input bytes as base64, a
 * non-zero exit and a timeout are successes, a signal cancels by call id, and a subprocess
 * streams its output, even output printed before `spawn` answered.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isFailure, isSuccess } from "@sdxc/result";
import { afterEach, describe, expect, test, vi } from "vitest";

import type { NativeStub } from "../test.js";

import { sendEvent, stubNative } from "../test.js";

import * as process from "./process.js";

/** The stub each test installs, removed after it. */
const STUB: { native?: NativeStub } = {};

/** A run that exited without printing. */
const QUIET: process.RunResult = { code: 0, signal: null, stdout: "", stderr: "", timedOut: false };

afterEach(() => {
	STUB.native?.restore();
	vi.restoreAllMocks();
});

/** Every chunk `stream` yields until it ends. */
async function collect(stream: AsyncIterable<string>): Promise<string[]> {
	let chunks: string[] = [];
	for await (let chunk of stream) chunks.push(chunk);
	return chunks;
}

describe("run", () => {
	test("sends the command, its arguments, options and an id, and answers the output", async () => {
		let answer: process.RunResult = { ...QUIET, code: 1, stderr: "nope\n" };
		STUB.native = stubNative({ "process.run": { value: answer } });
		let result = await process.run("git", ["status", "--short"], {
			cwd: "~/Code",
			env: { GIT_PAGER: "cat" },
			timeout: 5000,
			maxBuffer: 1024,
		});

		expect(isSuccess(result) && result.data).toEqual(answer);
		expect(STUB.native.calls[0]).toEqual({
			module: "process",
			method: "run",
			args: {
				command: "git",
				args: ["status", "--short"],
				cwd: "~/Code",
				env: { GIT_PAGER: "cat" },
				timeout: 5000,
				maxBuffer: 1024,
			},
		});
	});

	test("answers a timed-out run as a success with the output so far", async () => {
		let answer: process.RunResult = {
			...QUIET,
			code: null,
			signal: "SIGTERM",
			stdout: "half",
			timedOut: true,
		};
		STUB.native = stubNative({ "process.run": { value: answer } });
		let result = await process.run("/bin/sleep", ["10"], { timeout: 10 });

		expect(isSuccess(result) && result.data).toEqual(answer);
	});

	test("sends text input as is and bytes as base64", async () => {
		STUB.native = stubNative({ "process.run": { value: QUIET } });
		await process.run("/bin/cat", [], { input: "hi" });
		await process.run("/bin/cat", [], { input: new Uint8Array([104, 105]) });

		expect(STUB.native.calls.map((message) => message.args.input)).toEqual([
			"hi",
			{ base64: "aGk=" },
		]);
	});

	test("keeps a sandbox refusal's code", async () => {
		STUB.native = stubNative({
			"process.run": { error: { code: "unsupported", message: "Bundle only." } },
		});
		let result = await process.run("/usr/bin/git");

		expect(isFailure(result) && result.error.code).toBe("unsupported");
	});

	test("an already aborted signal fails with aborted without calling Swift", async () => {
		STUB.native = stubNative({ "process.run": { value: QUIET } });
		let result = await process.run("/bin/echo", ["hi"], { signal: AbortSignal.abort() });

		expect(isFailure(result) && result.error.code).toBe("aborted");
		expect(STUB.native.calls).toEqual([]);
	});

	test("aborting mid-run fails with aborted and cancels that run by its call id", async () => {
		let controller = new AbortController();
		STUB.native = stubNative({
			"process.run": async () => {
				controller.abort();
				await Promise.resolve();
				return { error: { code: "aborted", message: "Aborted." } };
			},
			"process.cancel": {},
		});
		let result = await process.run("/bin/sleep", ["10"], { signal: controller.signal });

		expect(isFailure(result) && result.error.code).toBe("aborted");
		let [started, cancel] = STUB.native.calls;
		expect(started?.args.callId).toEqual(expect.any(String));
		expect(cancel).toEqual({
			module: "process",
			method: "cancel",
			args: { callId: started?.args.callId },
		});
	});
});

describe("spawn", () => {
	test("streams output printed before spawn answered, then settles exited", async () => {
		STUB.native = stubNative({
			"process.spawn": (args) => {
				sendEvent("process-output", { id: args.id, type: "stdout", data: "hi\n" });
				sendEvent("process-output", { id: args.id, type: "stderr", data: "warn\n" });
				sendEvent("process-output", { id: "other", type: "stdout", data: "not mine\n" });
				sendEvent("process-output", { id: args.id, type: "exit", code: 0, signal: null });
				return { value: { pid: 42 } };
			},
		});
		let spawned = await process.spawn("/bin/echo", ["hi"]);
		if (!isSuccess(spawned)) throw new Error("spawn failed");
		let child = spawned.data;

		expect(child.pid).toBe(42);
		expect(await collect(child.stdout)).toEqual(["hi\n"]);
		expect(await collect(child.stderr)).toEqual(["warn\n"]);
		expect(await child.exited).toEqual({ code: 0, signal: null });
	});

	test("write, end and kill name the process, and kill after the exit sends nothing", async () => {
		STUB.native = stubNative({
			"process.spawn": { value: { pid: 7 } },
			"process.write": {},
			"process.end": {},
			"process.kill": {},
		});
		let spawned = await process.spawn("/bin/cat", [], { encoding: "base64" });
		if (!isSuccess(spawned)) throw new Error("spawn failed");
		let child = spawned.data;
		let id = STUB.native.calls[0]?.args.id;
		await child.write("line\n");
		await child.write(new Uint8Array([104, 105]));
		await child.end();
		await child.kill("SIGINT");
		sendEvent("process-output", { id, type: "exit", code: null, signal: "SIGINT" });
		await child.exited;
		let late = await child.kill();
		let written = await child.write("late");

		expect(isSuccess(late)).toBe(true);
		expect(isFailure(written) && written.error.code).toBe("closed");
		expect(STUB.native.calls.map((message) => [message.method, message.args])).toEqual([
			["spawn", { id, command: "/bin/cat", args: [], encoding: "base64" }],
			["write", { id, data: "line\n" }],
			["write", { id, data: { base64: "aGk=" } }],
			["end", { id }],
			["kill", { id, signal: "SIGINT" }],
		]);
	});

	test("aborting a running subprocess cancels it by its call id", async () => {
		let controller = new AbortController();
		STUB.native = stubNative({ "process.spawn": { value: { pid: 7 } }, "process.cancel": {} });
		let spawned = await process.spawn("/usr/bin/tail", ["-f", "log"], {
			signal: controller.signal,
		});
		controller.abort();

		expect(isSuccess(spawned)).toBe(true);
		let [started, cancel] = STUB.native.calls;
		expect(started?.args.callId).toEqual(expect.any(String));
		expect(cancel).toEqual({
			module: "process",
			method: "cancel",
			args: { callId: started?.args.callId },
		});
	});

	test("a signal cancels a subprocess where AbortSignal.any is missing", async () => {
		vi.spyOn(AbortSignal, "any").mockImplementation(() => {
			throw new TypeError("not a function");
		});
		let controller = new AbortController();
		STUB.native = stubNative({ "process.spawn": { value: { pid: 7 } }, "process.cancel": {} });
		let spawned = await process.spawn("/usr/bin/tail", ["-f", "log"], {
			signal: controller.signal,
		});
		controller.abort();

		expect(isSuccess(spawned)).toBe(true);
		let [started, cancel] = STUB.native.calls;
		expect(cancel).toEqual({
			module: "process",
			method: "cancel",
			args: { callId: started?.args.callId },
		});
	});

	test("aborting before spawn answers cancels the process and fails with aborted", async () => {
		let controller = new AbortController();
		STUB.native = stubNative({
			"process.spawn": () => {
				controller.abort();
				return { value: { pid: 7 } };
			},
			"process.cancel": {},
		});
		let spawned = await process.spawn("/bin/cat", [], { signal: controller.signal });

		expect(isFailure(spawned) && spawned.error.code).toBe("aborted");
		expect(STUB.native.calls.at(-1)?.method).toBe("cancel");
	});

	test("an already aborted signal fails with aborted without calling Swift", async () => {
		STUB.native = stubNative({ "process.spawn": { value: { pid: 7 } } });
		let spawned = await process.spawn("/bin/cat", [], { signal: AbortSignal.abort() });

		expect(isFailure(spawned) && spawned.error.code).toBe("aborted");
		expect(STUB.native.calls).toEqual([]);
	});

	test("leaving a stream early keeps the others running", async () => {
		STUB.native = stubNative({ "process.spawn": { value: { pid: 7 } } });
		let spawned = await process.spawn("/bin/cat");
		if (!isSuccess(spawned)) throw new Error("spawn failed");
		let child = spawned.data;
		let id = STUB.native.calls[0]?.args.id;
		sendEvent("process-output", { id, type: "stdout", data: "a" });
		sendEvent("process-output", { id, type: "stderr", data: "b" });
		await Promise.resolve();
		for await (let chunk of child.stdout) {
			expect(chunk).toBe("a");
			break;
		}
		sendEvent("process-output", { id, type: "stdout", data: "dropped" });
		sendEvent("process-output", { id, type: "exit", code: 0, signal: null });

		expect(await collect(child.stdout)).toEqual([]);
		expect(await collect(child.stderr)).toEqual(["b"]);
	});
});

describe("which", () => {
	test("answers a path or null", async () => {
		STUB.native = stubNative({
			"process.which": (args) => ({ value: args.name === "git" ? "/usr/bin/git" : null }),
		});
		let git = await process.which("git");
		let missing = await process.which("nope");

		expect(isSuccess(git) && git.data).toBe("/usr/bin/git");
		expect(isSuccess(missing) && missing.data).toBeNull();
	});
});

test("fails as unavailable outside the app", async () => {
	let result = await process.run("/bin/echo", ["hi"]);

	expect(isFailure(result) && result.error.code).toBe("unavailable");
});
