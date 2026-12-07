/**
 * Tests for the power wrappers: how `keepAwake` holds and releases by signal or callback,
 * how replies map, and that lock, power source and thermal changes reach `on("power", …)`.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isFailure, isSuccess } from "@sdxc/result";
import { afterEach, describe, expect, expectTypeOf, test } from "vitest";

import type { NativeStub } from "../test.js";

import { sendEvent, stubNative } from "../test.js";

import type { DesktopEvents } from "./events.js";

import { on } from "./events.js";
import * as power from "./power.js";

/** The stub each test installs, removed after it. */
const STUB: { native?: NativeStub } = {};

afterEach(() => STUB.native?.restore());

describe("power", () => {
	test("keepAwake with a signal holds until it aborts, then cancels the same id", async () => {
		let native = stubNative({ "power.keepAwake": {}, "power.cancel": {} });
		STUB.native = native;
		let controller = new AbortController();
		let held = await power.keepAwake("display", {
			reason: "Presenting",
			signal: controller.signal,
		});

		expect(isSuccess(held)).toBe(true);
		expect(native.calls.map(({ method }) => method)).toEqual(["keepAwake"]);
		controller.abort();
		controller.abort();
		await Promise.resolve();

		let [grant, cancel, ...rest] = native.calls;
		expect(grant?.args).toEqual({ id: expect.any(String), kind: "display", reason: "Presenting" });
		expect(cancel).toEqual({ module: "power", method: "cancel", args: { id: grant?.args["id"] } });
		expect(rest).toEqual([]);
	});

	test("keepAwake fails with aborted and never reaches Swift for an aborted signal", async () => {
		let native = stubNative({ "power.keepAwake": {} });
		STUB.native = native;
		let result = await power.keepAwake("system", { signal: AbortSignal.abort() });

		expect(isFailure(result) && result.error.code).toBe("aborted");
		expect(native.calls).toEqual([]);
	});

	test("keepAwake releases a hold whose signal aborts while macOS grants it", async () => {
		let controller = new AbortController();
		let native = stubNative({
			"power.keepAwake": () => {
				controller.abort();
				return {};
			},
			"power.cancel": {},
		});
		STUB.native = native;
		let result = await power.keepAwake("system", { signal: controller.signal });

		expect(isFailure(result) && result.error.code).toBe("aborted");
		expect(native.calls.map(({ method }) => method)).toEqual(["keepAwake", "cancel"]);
	});

	test("keepAwake with a callback holds while it runs and answers its value", async () => {
		let native = stubNative({ "power.keepAwake": {}, "power.cancel": {} });
		STUB.native = native;
		let during: string[] = [];
		let result = await power.keepAwake("system", async (signal) => {
			during = native.calls.map(({ method }) => method);
			return signal.aborted ? "aborted" : "exported";
		});

		expect(isSuccess(result) && result.data).toBe("exported");
		expect(during).toEqual(["keepAwake"]);
		expect(native.calls.map(({ method }) => method)).toEqual(["keepAwake", "cancel"]);
		expect(native.calls[0]?.args).toEqual({ id: expect.any(String), kind: "system" });
	});

	test("keepAwake releases the hold when the callback throws", async () => {
		let native = stubNative({ "power.keepAwake": {}, "power.cancel": {} });
		STUB.native = native;
		let work = power.keepAwake("system", () => {
			throw new Error("disk full");
		});

		await expect(work).rejects.toThrow("disk full");
		expect(native.calls.map(({ method }) => method)).toEqual(["keepAwake", "cancel"]);
	});

	test("keepAwake aborts the callback's signal and releases once when the outer signal aborts", async () => {
		let native = stubNative({ "power.keepAwake": {}, "power.cancel": {} });
		STUB.native = native;
		let controller = new AbortController();
		let result = await power.keepAwake(
			"system",
			async (signal) => {
				controller.abort("left the page");
				return signal.reason;
			},
			{ signal: controller.signal },
		);

		expect(isSuccess(result) && result.data).toBe("left the page");
		expect(native.calls.map(({ method }) => method)).toEqual(["keepAwake", "cancel"]);
	});

	test("keepAwake skips the callback when macOS refuses the hold", async () => {
		STUB.native = stubNative({ "power.keepAwake": { error: { code: "failed" } } });
		let ran = false;
		let result = await power.keepAwake("display", () => {
			ran = true;
		});

		expect(isFailure(result) && result.error.code).toBe("failed");
		expect(ran).toBe(false);
	});

	test("state answers the power state", async () => {
		let reading: power.PowerState = {
			source: "battery",
			battery: { level: 0.42, charging: false, minutesRemaining: 95 },
			thermal: "fair",
			lowPowerMode: false,
			idleSeconds: 12.5,
			locked: false,
		};
		STUB.native = stubNative({ "power.state": { value: reading } });
		let result = await power.state();

		expect(isSuccess(result) && result.data).toEqual(reading);
	});

	test("lock, power source, thermal and Low Power Mode changes reach the power listeners", async () => {
		let seen: DesktopEvents["power"][] = [];
		let stop = on("power", (detail) => seen.push(detail));
		sendEvent("power", { state: "lock" });
		sendEvent("power", { state: "battery" });
		sendEvent("power", { state: "ups" });
		sendEvent("power", { state: "thermal", thermal: "serious" });
		sendEvent("power", { state: "low-power", lowPowerMode: true });
		await Promise.resolve();
		stop();

		expect(seen).toEqual([
			{ state: "lock" },
			{ state: "battery" },
			{ state: "ups" },
			{ state: "thermal", thermal: "serious" },
			{ state: "low-power", lowPowerMode: true },
		]);
	});

	test("the power event types the UPS and Low Power Mode changes the host sends", () => {
		expectTypeOf<Extract<DesktopEvents["power"], { state: "low-power" }>>().toEqualTypeOf<{
			state: "low-power";
			lowPowerMode: boolean;
		}>();
		expectTypeOf<"ups">().toExtend<DesktopEvents["power"]["state"]>();
	});
});
