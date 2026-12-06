/**
 * Tests for the audio wrappers: recording options, stopping, aborting through a signal, the
 * `undeclared` failure of an app without `permissions.microphone`, and level and end events.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isFailure, isSuccess } from "@sdxc/result";
import { afterEach, describe, expect, test, vi } from "vitest";

import type { NativeStub } from "../test.js";

import { sendEvent, stubNative } from "../test.js";

import type { DesktopEvents } from "./events.js";

import * as audio from "./audio.js";
import { on } from "./events.js";

/** The stub each test installs, removed after it. */
const STUB: { native?: NativeStub } = {};

/** What `audio.record` answers in these tests. */
const STARTED: audio.Recording = { id: "r1", path: "/tmp/r1.m4a", duration: 0, state: "recording" };

afterEach(() => {
	STUB.native?.restore();
	vi.restoreAllMocks();
});

describe("audio", () => {
	test("record sends its options with maxDuration in seconds", async () => {
		let native = stubNative({ "audio.record": { value: STARTED } });
		STUB.native = native;
		let result = await audio.record({
			format: "wav",
			maxDuration: "30 seconds",
			levels: true,
			overwrite: true,
		});

		expect(isSuccess(result) && result.data).toMatchObject(STARTED);
		expect(native.calls[0]?.args).toEqual({
			format: "wav",
			maxSeconds: 30,
			levels: true,
			overwrite: true,
			callId: expect.any(String),
		});
	});

	test("record keeps undeclared and exists", async () => {
		STUB.native = stubNative({ "audio.record": { error: { code: "undeclared" } } });
		let undeclared = await audio.record();
		STUB.native.restore();
		STUB.native = stubNative({ "audio.record": { error: { code: "exists" } } });
		let exists = await audio.record({ path: "/tmp/taken.m4a" });

		expect(isFailure(undeclared) && undeclared.error.code).toBe("undeclared");
		expect(isFailure(exists) && exists.error.code).toBe("exists");
	});

	test("an already aborted signal fails with aborted and never reaches Swift", async () => {
		let native = stubNative({ "audio.record": { value: STARTED } });
		STUB.native = native;
		let result = await audio.record({ signal: AbortSignal.abort() });

		expect(isFailure(result) && result.error.code).toBe("aborted");
		expect(native.calls).toEqual([]);
	});

	test("aborting the signal mid-recording cancels the record call", async () => {
		let native = stubNative({ "audio.record": { value: STARTED }, "audio.cancel": {} });
		STUB.native = native;
		let controller = new AbortController();
		await audio.record({ signal: controller.signal });
		controller.abort();

		let callId = native.calls[0]?.args.callId;
		expect(native.calls[1]).toEqual({ module: "audio", method: "cancel", args: { callId } });
	});

	test("a signal works where AbortSignal.any is missing, as on macOS 14.0 to 14.3", async () => {
		vi.spyOn(AbortSignal, "any").mockImplementation(() => {
			throw new TypeError("not a function");
		});
		let native = stubNative({ "audio.record": { value: STARTED }, "audio.cancel": {} });
		STUB.native = native;
		let controller = new AbortController();
		let result = await audio.record({ signal: controller.signal });
		controller.abort();

		expect(isSuccess(result)).toBe(true);
		expect(native.calls.at(-1)?.method).toBe("cancel");
	});

	test("stop answers how the recording ended", async () => {
		let finished: audio.Recording = { ...STARTED, duration: 4.2, state: "finished" };
		let native = stubNative({
			"audio.record": { value: STARTED },
			"audio.stop": { value: finished },
			"audio.cancel": {},
		});
		STUB.native = native;
		let started = await audio.record();
		let result = isSuccess(started) ? await started.data.stop() : started;

		expect(isSuccess(result) && result.data).toEqual(finished);
		expect(native.calls[1]).toEqual({ module: "audio", method: "stop", args: { id: "r1" } });
	});

	test("pause and resume send the id and answer the new state", async () => {
		let paused: audio.Recording = { ...STARTED, duration: 3, state: "paused" };
		let native = stubNative({
			"audio.record": { value: STARTED },
			"audio.pause": { value: paused },
			"audio.resume": { value: { ...paused, state: "recording" } },
		});
		STUB.native = native;
		let started = await audio.record();
		if (!isSuccess(started)) throw started.error;
		let pause = await started.data.pause();
		let resume = await started.data.resume();

		expect(isSuccess(pause) && pause.data.state).toBe("paused");
		expect(isSuccess(resume) && resume.data.state).toBe("recording");
		expect(native.calls.slice(1)).toEqual([
			{ module: "audio", method: "pause", args: { id: "r1" } },
			{ module: "audio", method: "resume", args: { id: "r1" } },
		]);
	});

	test("a paused event keeps the signal able to abort the recording", async () => {
		let native = stubNative({ "audio.record": { value: STARTED }, "audio.cancel": {} });
		STUB.native = native;
		let controller = new AbortController();
		await audio.record({ signal: controller.signal });
		sendEvent("audio", { ...STARTED, duration: 3, state: "paused" });
		await Promise.resolve();
		controller.abort();

		expect(native.calls.at(-1)?.method).toBe("cancel");
	});

	test("a recording that ended by itself ignores a later abort", async () => {
		let native = stubNative({ "audio.record": { value: STARTED }, "audio.cancel": {} });
		STUB.native = native;
		let controller = new AbortController();
		await audio.record({ signal: controller.signal });
		sendEvent("audio", { ...STARTED, duration: 30, state: "finished" });
		await Promise.resolve();
		let calls = native.calls.length;
		controller.abort();

		expect(native.calls.length).toBe(calls);
	});

	test("levels and the end of a recording reach the audio listeners", async () => {
		let seen: DesktopEvents["audio"][] = [];
		let stop = on("audio", (detail) => seen.push(detail));
		sendEvent("audio", { id: "r1", state: "level", level: 0.4, duration: 1 });
		sendEvent("audio", {
			...STARTED,
			duration: 2,
			state: "failed",
			error: { code: "failed", message: "The disk is full." },
		});
		await Promise.resolve();
		stop();

		expect(seen.map((event) => event.state)).toEqual(["level", "failed"]);
	});
});
