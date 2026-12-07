/**
 * Tests for the permissions wrappers: the kind each call sends, the states answered, the
 * `undeclared` failure, `watch` re-reading on activation, and a declared set's report.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isFailure, isSuccess } from "@sdxc/result";
import { afterEach, describe, expect, test } from "vitest";

import type { NativeStub } from "../test.js";

import { sendEvent, stubNative } from "../test.js";

import type { PermissionState } from "./permissions.js";

import * as permissions from "./permissions.js";

/** The stub each test installs, removed after it. */
const STUB: { native?: NativeStub } = {};

afterEach(() => STUB.native?.restore());

/** Answers `permissions.query` from `states`, which a test changes as the user would. */
function stubStates(states: Record<string, PermissionState>): NativeStub {
	let native = stubNative({
		"permissions.query": ({ kind }) => ({ value: states[String(kind)] }),
		"permissions.request": ({ kind }) => {
			states[String(kind)] = "granted";
			return { value: "granted" };
		},
	});
	STUB.native = native;
	return native;
}

/** Lets the event loop run the reads an activation started. */
async function settle(): Promise<void> {
	for (let turn = 0; turn < 5; turn++) await Promise.resolve();
}

describe("permissions", () => {
	test("query sends the kind and answers the state", async () => {
		let native = stubNative({ "permissions.query": { value: "prompt" } });
		STUB.native = native;
		let result = await permissions.query("camera");

		expect(native.calls).toEqual([
			{ module: "permissions", method: "query", args: { kind: "camera" } },
		]);
		expect(isSuccess(result) && result.data).toBe("prompt");
	});

	test("request answers the state the user chose", async () => {
		let native = stubNative({ "permissions.request": { value: "granted" } });
		STUB.native = native;
		let result = await permissions.request("screenRecording");

		expect(native.calls[0]?.args).toEqual({ kind: "screenRecording" });
		expect(isSuccess(result) && result.data).toBe("granted");
	});

	test("request maps a kind the config leaves out to undeclared", async () => {
		STUB.native = stubNative({ "permissions.request": { error: { code: "undeclared" } } });
		let result = await permissions.request("contacts");

		expect(isFailure(result) && result.error.code).toBe("undeclared");
	});

	test("openSettings sends the kind", async () => {
		let native = stubNative({ "permissions.openSettings": { value: null } });
		STUB.native = native;
		let result = await permissions.openSettings("fullDiskAccess");

		expect(isSuccess(result)).toBe(true);
		expect(native.calls[0]?.args).toEqual({ kind: "fullDiskAccess" });
	});

	test("appleMusic is a kind, failing with undeclared without the musickit capability", async () => {
		let native = stubNative({
			"permissions.query": { error: { code: "undeclared", message: "musickit" } },
		});
		STUB.native = native;
		let result = await permissions.define({ appleMusic: "required" }).query();

		expect(native.calls[0]?.args).toEqual({ kind: "appleMusic" });
		expect(isFailure(result) && result.error.code).toBe("undeclared");
	});

	test("every call fails with unavailable outside the app", async () => {
		let result = await permissions.query("location");

		expect(isFailure(result) && result.error.code).toBe("unavailable");
	});

	test("watch yields the state now and each change on activation", async () => {
		let states: Record<string, PermissionState> = { accessibility: "denied" };
		stubStates(states);
		let controller = new AbortController();
		let watched = await permissions.watch("accessibility", { signal: controller.signal });
		if (isFailure(watched)) throw watched.error;
		let seen: PermissionState[] = [];
		let done = (async () => {
			for await (let state of watched.data) seen.push(state);
		})();
		await settle();
		sendEvent("activity", { active: true });
		await settle();
		states.accessibility = "granted";
		sendEvent("activity", { active: false });
		sendEvent("activity", { active: true });
		await settle();
		controller.abort();
		await done;

		expect(seen).toEqual(["denied", "granted"]);
	});

	test("watch fails at once when the first read fails", async () => {
		let result = await permissions.watch("camera");

		expect(isFailure(result) && result.error.code).toBe("unavailable");
	});

	test("a defined set reports every kind and the required ones missing", async () => {
		stubStates({ microphone: "prompt", screenRecording: "denied" });
		let recorder = permissions.define({ microphone: "required", screenRecording: "optional" });
		let report = await recorder.query();

		expect(isSuccess(report) && report.data).toEqual({
			states: { microphone: "prompt", screenRecording: "denied" },
			ready: false,
			missing: ["microphone"],
		});
	});

	test("a defined set asks only for the kinds still at prompt, one at a time", async () => {
		let native = stubStates({ camera: "granted", microphone: "prompt" });
		let call = permissions.define({ camera: "required", microphone: "required" });
		let report = await call.request();

		expect(native.calls.filter((sent) => sent.method === "request")).toEqual([
			{ module: "permissions", method: "request", args: { kind: "microphone" } },
		]);
		expect(isSuccess(report) && report.data.ready).toBe(true);
	});

	test("a defined set fails with the first kind that fails", async () => {
		STUB.native = stubNative({
			"permissions.query": { value: "prompt" },
			"permissions.request": { error: { code: "undeclared" } },
		});
		let report = await permissions.define({ contacts: "required" }).request();

		expect(isFailure(report) && report.error.code).toBe("undeclared");
	});

	test("a defined set's watch yields a report when any kind changes", async () => {
		let states: Record<string, PermissionState> = { camera: "prompt" };
		stubStates(states);
		let controller = new AbortController();
		let watched = await permissions
			.define({ camera: "required" })
			.watch({ signal: controller.signal });
		if (isFailure(watched)) throw watched.error;
		let ready: boolean[] = [];
		let done = (async () => {
			for await (let report of watched.data) ready.push(report.ready);
		})();
		await settle();
		states.camera = "granted";
		sendEvent("activity", { active: true });
		await settle();
		controller.abort();
		await done;

		expect(ready).toEqual([false, true]);
	});
});
