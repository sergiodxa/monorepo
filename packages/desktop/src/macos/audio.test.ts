/**
 * Tests for the audio wrappers: recording options, stopping, the `undeclared` failure of an
 * app without `permissions.microphone`, and level and end events.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isFailure, isSuccess } from "@sdxc/result";
import { afterEach, describe, expect, test } from "vitest";

import type { NativeStub } from "../test.js";

import { sendEvent, stubNative } from "../test.js";

import type { DesktopEvents } from "./events.js";

import * as audio from "./audio.js";
import { on } from "./events.js";

/** The stub each test installs, removed after it. */
const STUB: { native?: NativeStub } = {};

afterEach(() => STUB.native?.restore());

describe("audio", () => {
	test("record sends its options and answers the id and path", async () => {
		let native = stubNative({ "audio.record": { value: { id: "r1", path: "/tmp/r1.m4a" } } });
		STUB.native = native;
		let result = await audio.record({ format: "wav", maxSeconds: 30, levels: true });

		expect(isSuccess(result) && result.data).toEqual({ id: "r1", path: "/tmp/r1.m4a" });
		expect(native.calls[0]?.args).toEqual({ format: "wav", maxSeconds: 30, levels: true });
	});

	test("record keeps undeclared", async () => {
		STUB.native = stubNative({ "audio.record": { error: { code: "undeclared" } } });
		let result = await audio.record();

		expect(isFailure(result) && result.error.code).toBe("undeclared");
	});

	test("stop answers the finished recording and cancel sends the id", async () => {
		let finished: audio.FinishedRecording = {
			id: "r1",
			path: "/tmp/r1.m4a",
			duration: 4.2,
			state: "finished",
		};
		let native = stubNative({ "audio.stop": { value: finished }, "audio.cancel": {} });
		STUB.native = native;
		let result = await audio.stop("r1");
		await audio.cancel("r2");

		expect(isSuccess(result) && result.data).toEqual(finished);
		expect(native.calls.map((message) => message.args)).toEqual([{ id: "r1" }, { id: "r2" }]);
	});

	test("levels and the end of a recording reach the audio listeners", async () => {
		let seen: DesktopEvents["audio"][] = [];
		let stop = on("audio", (detail) => seen.push(detail));
		sendEvent("audio", { id: "r1", state: "level", level: 0.4, duration: 1 });
		sendEvent("audio", { id: "r1", state: "finished", path: "/tmp/r1.m4a", duration: 2 });
		await Promise.resolve();
		stop();

		expect(seen.map((event) => event.state)).toEqual(["level", "finished"]);
	});
});
