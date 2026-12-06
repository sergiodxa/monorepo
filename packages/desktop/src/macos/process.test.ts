/**
 * Tests for the process wrappers: arguments cross as an array, input bytes as base64,
 * a non-zero exit is a success, refusals keep their code, and output reaches listeners.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isFailure, isSuccess } from "@sdxc/result";
import { afterEach, describe, expect, test } from "vitest";

import type { NativeStub } from "../test.js";

import { sendEvent, stubNative } from "../test.js";

import type { ProcessOutput } from "./process.js";

import { on } from "./events.js";
import * as process from "./process.js";

/** The stub each test installs, removed after it. */
const STUB: { native?: NativeStub } = {};

afterEach(() => STUB.native?.restore());

describe("process", () => {
	test("run sends the command, its arguments and options, and answers the output", async () => {
		let answer: process.RunResult = { code: 1, signal: null, stdout: "", stderr: "nope\n" };
		STUB.native = stubNative({ "process.run": { value: answer } });
		let result = await process.run("git", ["status", "--short"], {
			cwd: "~/Code",
			env: { GIT_PAGER: "cat" },
			timeout: 5000,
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
			},
		});
	});

	test("run sends text input as is and bytes as base64", async () => {
		STUB.native = stubNative({
			"process.run": { value: { code: 0, signal: null, stdout: "", stderr: "" } },
		});
		await process.run("/bin/cat", [], { input: "hi" });
		await process.run("/bin/cat", [], { input: new Uint8Array([104, 105]) });

		expect(STUB.native.calls.map((message) => message.args.input)).toEqual([
			"hi",
			{ base64: "aGk=" },
		]);
	});

	test("run keeps a sandbox refusal's code", async () => {
		STUB.native = stubNative({
			"process.run": { error: { code: "unsupported", message: "Bundle only." } },
		});
		let result = await process.run("/usr/bin/git");

		expect(isFailure(result) && result.error.code).toBe("unsupported");
	});

	test("spawn answers an id, and write, end and kill name it", async () => {
		STUB.native = stubNative({
			"process.spawn": { value: "p1" },
			"process.write": { value: null },
			"process.end": { value: null },
			"process.kill": { value: null },
		});
		let spawned = await process.spawn("/bin/cat");
		await process.write("p1", "line\n");
		await process.end("p1");
		await process.kill("p1");
		await process.kill("p1", "SIGKILL");

		expect(isSuccess(spawned) && spawned.data).toBe("p1");
		expect(STUB.native.calls.map((message) => [message.method, message.args])).toEqual([
			["spawn", { command: "/bin/cat", args: [] }],
			["write", { id: "p1", data: "line\n" }],
			["end", { id: "p1" }],
			["kill", { id: "p1", signal: "SIGTERM" }],
			["kill", { id: "p1", signal: "SIGKILL" }],
		]);
	});

	test("which answers a path or null", async () => {
		STUB.native = stubNative({
			"process.which": (args) => ({ value: args.name === "git" ? "/usr/bin/git" : null }),
		});
		let git = await process.which("git");
		let missing = await process.which("nope");

		expect(isSuccess(git) && git.data).toBe("/usr/bin/git");
		expect(isSuccess(missing) && missing.data).toBeNull();
	});

	test("process-output events reach listeners, the exit last", async () => {
		let seen: ProcessOutput[] = [];
		let stop = on("process-output", (detail) => seen.push(detail));
		sendEvent("process-output", { id: "p1", type: "stdout", data: "hi\n" });
		sendEvent("process-output", { id: "p1", type: "exit", code: 0, signal: null });
		await Promise.resolve();
		stop();

		expect(seen).toEqual([
			{ id: "p1", type: "stdout", data: "hi\n" },
			{ id: "p1", type: "exit", code: 0, signal: null },
		]);
	});

	test("fails as unavailable outside the app", async () => {
		let result = await process.run("/bin/echo", ["hi"]);

		expect(isFailure(result) && result.error.code).toBe("unavailable");
	});
});
