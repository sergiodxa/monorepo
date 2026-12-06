/**
 * Tests for the permissions wrappers: the kind each call sends, the status answered,
 * and the `undeclared` failure a kind missing from the config comes back with.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isFailure, isSuccess } from "@sdxc/result";
import { afterEach, describe, expect, test } from "vitest";

import type { NativeStub } from "../test.js";

import { stubNative } from "../test.js";

import * as permissions from "./permissions.js";

/** The stub each test installs, removed after it. */
const STUB: { native?: NativeStub } = {};

afterEach(() => STUB.native?.restore());

describe("permissions", () => {
	test("status sends the kind and answers the status", async () => {
		let native = stubNative({ "permissions.status": { value: "not-determined" } });
		STUB.native = native;
		let result = await permissions.status("camera");

		expect(native.calls).toEqual([
			{ module: "permissions", method: "status", args: { kind: "camera" } },
		]);
		expect(isSuccess(result) && result.data).toBe("not-determined");
	});

	test("request answers the status the user chose", async () => {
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

	test("every call fails with unavailable outside the app", async () => {
		let result = await permissions.status("location");

		expect(isFailure(result) && result.error.code).toBe("unavailable");
	});
});
