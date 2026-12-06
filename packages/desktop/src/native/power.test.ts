/**
 * Tests for the power wrappers: the message each sends, how replies map, and that
 * lock, power source and thermal changes reach `on("power", …)`.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isFailure, isSuccess } from "@sdxc/result";
import { afterEach, describe, expect, test } from "vitest";

import type { NativeStub } from "../test.js";

import { sendEvent, stubNative } from "../test.js";

import type { DesktopEvents } from "./events.js";

import { on } from "./events.js";
import * as power from "./power.js";

/** The stub each test installs, removed after it. */
const STUB: { native?: NativeStub } = {};

afterEach(() => STUB.native?.restore());

describe("power", () => {
	test("preventSleep answers the assertion id and leaves out a missing reason", async () => {
		let native = stubNative({ "power.preventSleep": { value: 7 } });
		STUB.native = native;
		let display = await power.preventSleep("display");
		await power.preventSleep("system", "Exporting");

		expect(isSuccess(display) && display.data).toBe(7);
		expect(native.calls.map((message) => message.args)).toEqual([
			{ kind: "display" },
			{ kind: "system", reason: "Exporting" },
		]);
	});

	test("allowSleep sends the id and maps an unknown one to not-found", async () => {
		let native = stubNative({ "power.allowSleep": { error: { code: "not-found" } } });
		STUB.native = native;
		let result = await power.allowSleep(9);

		expect(native.calls[0]?.args).toEqual({ id: 9 });
		expect(isFailure(result) && result.error.code).toBe("not-found");
	});

	test("state answers the power state", async () => {
		let reading: power.PowerState = {
			onBattery: true,
			batteryLevel: 0.42,
			charging: false,
			thermal: "fair",
			lowPowerMode: false,
			idleSeconds: 12.5,
			locked: false,
		};
		STUB.native = stubNative({ "power.state": { value: reading } });
		let result = await power.state();

		expect(isSuccess(result) && result.data).toEqual(reading);
	});

	test("lock, battery and thermal changes reach the power listeners", async () => {
		let seen: DesktopEvents["power"][] = [];
		let stop = on("power", (detail) => seen.push(detail));
		sendEvent("power", { state: "lock" });
		sendEvent("power", { state: "battery" });
		sendEvent("power", { state: "thermal", thermal: "serious" });
		await Promise.resolve();
		stop();

		expect(seen).toEqual([
			{ state: "lock" },
			{ state: "battery" },
			{ state: "thermal", thermal: "serious" },
		]);
	});
});
