/**
 * Tests for the bluetooth wrappers: scan options and device records, UUIDs refused before
 * they reach Core Bluetooth, and a connected peripheral that reads, writes, subscribes and
 * disconnects through its signal.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isFailure, isSuccess } from "@sdxc/result";
import { afterEach, describe, expect, test } from "vitest";

import type { NativeStub } from "../test.js";

import { sendEvent, stubNative } from "../test.js";

import * as bluetooth from "./bluetooth.js";

/** The stub each test installs, removed after it. */
const STUB: { native?: NativeStub } = {};

afterEach(() => STUB.native?.restore());

/** The device id every connect test uses. */
const DEVICE_ID = "6B0A8C2E-1F3D-4B5A-9C7E-2D4F6A8B0C1E";

/** Lets queued event listeners and settled calls run. */
async function flush(): Promise<void> {
	for (let turn = 0; turn < 5; turn++) await Promise.resolve();
}

/** A connected peripheral over a stub that also answers `extra`. */
async function connected(
	extra: Parameters<typeof stubNative>[0] = {},
	signal?: AbortSignal,
): Promise<bluetooth.Peripheral> {
	STUB.native = stubNative({
		"bluetooth.connect": { value: { name: "Strap" } },
		"bluetooth.disconnect": { value: undefined },
		...extra,
	});
	let result = await bluetooth.connect(DEVICE_ID, { signal });
	if (!isSuccess(result)) throw new Error("connect failed");
	return result.data;
}

describe("state", () => {
	test("answers the radio's state", async () => {
		STUB.native = stubNative({ "bluetooth.state": { value: "off" } });
		let result = await bluetooth.state();

		expect(isSuccess(result) && result.data).toBe("off");
	});

	test("an undecided permission fails with prompt, so the app asks through permissions", async () => {
		STUB.native = stubNative({ "bluetooth.state": { error: { code: "prompt" } } });
		let result = await bluetooth.state();

		expect(isFailure(result) && result.error.code).toBe("prompt");
	});

	test("a refused permission fails with denied, the code every call uses", async () => {
		STUB.native = stubNative({ "bluetooth.state": { error: { code: "denied" } } });
		let result = await bluetooth.state();

		expect(isFailure(result) && result.error.code).toBe("denied");
	});
});

describe("scan", () => {
	test("sends the duration in milliseconds and decodes manufacturer bytes", async () => {
		let native = stubNative({
			"bluetooth.scan": {
				value: [
					{
						id: "UUID-1",
						name: "Strap",
						rssi: -48,
						services: ["180D"],
						manufacturerData: "TAAB",
						txPower: 4,
						connectable: true,
					},
				],
			},
		});
		STUB.native = native;
		let result = await bluetooth.scan({ duration: "3 seconds", services: ["180d"] });

		expect(native.calls[0]?.args).toEqual({ duration: 3000, services: ["180d"] });
		expect(isSuccess(result) && result.data[0]?.manufacturerData).toEqual(
			new Uint8Array([0x4c, 0x00, 0x01]),
		);
	});

	test("listens five seconds without a duration", async () => {
		let native = stubNative({ "bluetooth.scan": { value: [] } });
		STUB.native = native;
		await bluetooth.scan();

		expect(native.calls[0]?.args).toEqual({ duration: 5000, services: [] });
	});

	test("refuses a malformed service UUID before it reaches Core Bluetooth", async () => {
		let native = stubNative({ "bluetooth.scan": { value: [] } });
		STUB.native = native;
		let result = await bluetooth.scan({ services: ["heart-rate"] });

		expect(isFailure(result) && result.error.code).toBe("invalid");
		expect(native.calls).toHaveLength(0);
	});

	test("an aborted signal fails with aborted before calling Swift", async () => {
		let native = stubNative({ "bluetooth.scan": { value: [] } });
		STUB.native = native;
		let result = await bluetooth.scan({ signal: AbortSignal.abort() });

		expect(isFailure(result) && result.error.code).toBe("aborted");
		expect(native.calls).toHaveLength(0);
	});

	test("an undecided permission fails with prompt instead of asking", async () => {
		STUB.native = stubNative({ "bluetooth.scan": { error: { code: "prompt" } } });
		let result = await bluetooth.scan();

		expect(isFailure(result) && result.error.code).toBe("prompt");
	});

	test("a config without permissions.bluetooth fails with undeclared", async () => {
		STUB.native = stubNative({ "bluetooth.scan": { error: { code: "undeclared" } } });
		let result = await bluetooth.scan();

		expect(isFailure(result) && result.error.code).toBe("undeclared");
	});
});

describe("connect", () => {
	test("sends the device id and timeout and answers a peripheral with its name", async () => {
		let peripheral = await connected();

		expect(peripheral.name).toBe("Strap");
		expect(STUB.native?.calls[0]?.args).toEqual({ peripheral: DEVICE_ID, timeout: 15000 });
	});

	test("an undecided permission fails with prompt instead of asking", async () => {
		STUB.native = stubNative({ "bluetooth.connect": { error: { code: "prompt" } } });
		let result = await bluetooth.connect(DEVICE_ID);

		expect(isFailure(result) && result.error.code).toBe("prompt");
	});

	test("keeps a not-found failure", async () => {
		STUB.native = stubNative({ "bluetooth.connect": { error: { code: "not-found" } } });
		let result = await bluetooth.connect(DEVICE_ID);

		expect(isFailure(result) && result.error.code).toBe("not-found");
	});

	test("aborting the signal after connecting disconnects", async () => {
		let controller = new AbortController();
		await connected({}, controller.signal);
		controller.abort();
		await flush();

		expect(STUB.native?.calls.at(-1)).toMatchObject({
			method: "disconnect",
			args: { peripheral: DEVICE_ID },
		});
	});

	test("closed settles with the failure a dropped connection reports", async () => {
		let peripheral = await connected();
		sendEvent("bluetooth-disconnect", { peripheral: DEVICE_ID, error: "failed" });

		expect((await peripheral.closed)?.code).toBe("failed");
	});
});

describe("peripheral", () => {
	test("read decodes the value Swift answers as base64", async () => {
		let peripheral = await connected({ "bluetooth.read": { value: "ZA==" } });
		let result = await peripheral.read("180F", "2A19");

		expect(isSuccess(result) && result.data).toEqual(new Uint8Array([100]));
		expect(STUB.native?.calls.at(-1)?.args).toEqual({
			peripheral: DEVICE_ID,
			service: "180F",
			characteristic: "2A19",
		});
	});

	test("write sends the bytes as base64 and asks for no response when told", async () => {
		let peripheral = await connected({ "bluetooth.write": { value: undefined } });
		await peripheral.write("FFE0", "FFE1", new Uint8Array([1, 2]), { withoutResponse: true });

		expect(STUB.native?.calls.at(-1)?.args).toMatchObject({ value: "AQI=", response: false });
	});

	test("read refuses a malformed characteristic UUID before calling Swift", async () => {
		let peripheral = await connected({ "bluetooth.read": { value: "" } });
		let result = await peripheral.read("180F", "battery");

		expect(isFailure(result) && result.error.code).toBe("invalid");
		expect(STUB.native?.calls.some((message) => message.method === "read")).toBe(false);
	});

	test("subscribe yields each value until the device disconnects", async () => {
		let peripheral = await connected({ "bluetooth.subscribe": { value: undefined } });
		let result = await peripheral.subscribe("180D", "2A37");
		if (!isSuccess(result)) throw new Error("subscribe failed");
		let subscription = STUB.native?.calls.at(-1)?.args.subscription;
		sendEvent("bluetooth-value", { subscription, value: "AEg=" });
		sendEvent("bluetooth-value", { subscription: "other", value: "AAA=" });
		await flush();
		sendEvent("bluetooth-disconnect", { peripheral: DEVICE_ID, error: null });
		let values: Uint8Array[] = [];
		for await (let value of result.data) values.push(value);

		expect(values).toEqual([new Uint8Array([0, 72])]);
	});

	test("leaving the subscribe loop cancels the subscription in Swift", async () => {
		let peripheral = await connected({
			"bluetooth.subscribe": { value: undefined },
			"bluetooth.cancel": { value: undefined },
		});
		let result = await peripheral.subscribe("180D", "2A37");
		if (!isSuccess(result)) throw new Error("subscribe failed");
		let { subscription, callId } = STUB.native?.calls.at(-1)?.args ?? {};
		sendEvent("bluetooth-value", { subscription, value: "AEg=" });
		for await (let _ of result.data) break;
		await flush();

		expect(STUB.native?.calls.at(-1)).toMatchObject({ method: "cancel", args: { callId } });
	});
});
