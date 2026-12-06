/**
 * Tests for the updates wrappers: the message each sends and how replies map.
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
import * as updates from "./updates.js";

/** The stub each test installs, removed after it. */
const STUB: { native?: NativeStub } = {};

afterEach(() => STUB.native?.restore());

describe("updates", () => {
	test("check answers what the feed offers", async () => {
		let offer = {
			available: true,
			version: "1.2.0",
			url: "https://example.com/a.zip",
			sha256: "ab",
		};
		let native = stubNative({ "updates.check": { value: offer } });
		STUB.native = native;
		let result = await updates.check();

		expect(isSuccess(result) && result.data).toEqual(offer);
		expect(native.calls).toEqual([{ module: "updates", method: "check", args: {} }]);
	});

	test("check fails with no-feed when the app declares none", async () => {
		STUB.native = stubNative({ "updates.check": { error: { code: "no-feed" } } });
		let result = await updates.check();

		expect(isFailure(result) && result.error.code).toBe("no-feed");
	});

	test("install passes Swift's refusal through", async () => {
		STUB.native = stubNative({ "updates.install": { error: { code: "signature" } } });
		let result = await updates.install();

		expect(isFailure(result) && result.error.code).toBe("signature");
	});

	test("install progress reaches the update listeners", async () => {
		let seen: DesktopEvents["update"][] = [];
		let stop = on("update", (detail) => seen.push(detail));
		sendEvent("update", { state: "downloading", received: 512, total: 2048 });
		sendEvent("update", { state: "verifying" });
		sendEvent("update", { state: "failed", message: "Offline" });
		await Promise.resolve();
		stop();

		expect(seen).toEqual([
			{ state: "downloading", received: 512, total: 2048 },
			{ state: "verifying" },
			{ state: "failed", message: "Offline" },
		]);
	});
});
