/**
 * Tests for the bluetooth wrappers: the scan options sent, the devices answered, and
 * the failure a config without `permissions.bluetooth` comes back with.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isFailure, isSuccess } from "@sdxc/result";
import { afterEach, describe, expect, test } from "vitest";

import type { NativeStub } from "../test.js";

import { stubNative } from "../test.js";

import * as bluetooth from "./bluetooth.js";

/** The stub each test installs, removed after it. */
const STUB: { native?: NativeStub } = {};

afterEach(() => STUB.native?.restore());

describe("bluetooth", () => {
	test("scan sends its options and answers the devices", async () => {
		let device: bluetooth.BluetoothDevice = { id: "UUID-1", name: "Keyboard", rssi: -48 };
		let native = stubNative({ "bluetooth.scan": { value: [device] } });
		STUB.native = native;
		let result = await bluetooth.scan({ seconds: 3, services: ["180D"] });

		expect(isSuccess(result) && result.data).toEqual([device]);
		expect(native.calls[0]?.args).toEqual({ seconds: 3, services: ["180D"] });
	});

	test("state answers the radio's state", async () => {
		STUB.native = stubNative({ "bluetooth.state": { value: "off" } });
		let result = await bluetooth.state();

		expect(isSuccess(result) && result.data).toBe("off");
	});

	test("a config without permissions.bluetooth fails with undeclared", async () => {
		STUB.native = stubNative({ "bluetooth.scan": { error: { code: "undeclared" } } });
		let result = await bluetooth.scan();

		expect(isFailure(result) && result.error.code).toBe("undeclared");
	});
});
