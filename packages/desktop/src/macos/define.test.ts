/**
 * Tests for `defineNative`: the message each typed function sends to the app's module,
 * how replies map to results, and that an app's own events reach `on()` once declared.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Result } from "@sdxc/result";

import { isFailure, isSuccess } from "@sdxc/result";
import { afterEach, describe, expect, expectTypeOf, test } from "vitest";

import type { NativeStub } from "../test.js";

import { sendEvent, stubNative } from "../test.js";

import type { NativeError } from "./call.js";

import { defineNative } from "./define.js";
import { on } from "./events.js";

declare module "./events.js" {
	interface DesktopEvents {
		tempo: { bpm: number };
	}
}

/** The methods of the app's sample `tempo` module. */
interface Tempo {
	tap(): { bpm: number } | null;
	setMeter(args: { beats: number; unit: number }): void;
	detect(args: { path: string; signal?: AbortSignal }): number;
}

/** The stub each test installs, removed after it. */
const STUB: { native?: NativeStub } = {};

afterEach(() => STUB.native?.restore());

describe("defineNative", () => {
	test("calls the named module with the method and its argument object", async () => {
		let native = stubNative({ "tempo.tap": { value: { bpm: 120 } }, "tempo.setMeter": {} });
		STUB.native = native;
		let tempo = defineNative<Tempo>("tempo");
		let tapped = await tempo.tap();
		await tempo.setMeter({ beats: 6, unit: 8 });

		expect(isSuccess(tapped) && tapped.data).toEqual({ bpm: 120 });
		expect(native.calls).toEqual([
			{ module: "tempo", method: "tap", args: {} },
			{ module: "tempo", method: "setMeter", args: { beats: 6, unit: 8 } },
		]);
	});

	test("cancels the call with the signal in its argument object", async () => {
		let native = stubNative({ "tempo.detect": () => new Promise(() => {}), "tempo.cancel": {} });
		STUB.native = native;
		let controller = new AbortController();
		let pending = defineNative<Tempo>("tempo").detect({
			path: "/a.m4a",
			signal: controller.signal,
		});
		controller.abort();
		let result = await pending;
		let callId = native.calls[0]?.args.callId;

		expect(isFailure(result) && result.error.code).toBe("aborted");
		expect(native.calls).toEqual([
			{ module: "tempo", method: "detect", args: { path: "/a.m4a", callId } },
			{ module: "tempo", method: "cancel", args: { callId } },
		]);
	});

	test("answers the module's error code as a failure", async () => {
		STUB.native = stubNative({ "tempo.tap": { error: { code: "busy" } } });
		let result = await defineNative<Tempo>("tempo").tap();

		expect(isFailure(result) && result.error.code).toBe("busy");
	});

	test("fails with unavailable outside the app", async () => {
		let result = await defineNative<Tempo>("tempo").tap();

		expect(isFailure(result) && result.error.code).toBe("unavailable");
	});

	test("stays awaitable, since then is never a method", async () => {
		let tempo = defineNative<Tempo>("tempo");

		expect(await Promise.resolve(tempo)).toBe(tempo);
	});

	test("types each function from the interface", () => {
		let tempo = defineNative<Tempo>("tempo");

		expectTypeOf(tempo.setMeter).parameters.toEqualTypeOf<[{ beats: number; unit: number }]>();
		expectTypeOf(tempo.tap).returns.resolves.toEqualTypeOf<
			Result<{ bpm: number } | null, NativeError>
		>();
	});

	test("an event declared on DesktopEvents reaches its listeners typed", async () => {
		let seen: number[] = [];
		let stop = on("tempo", (detail) => seen.push(detail.bpm));
		sendEvent("tempo", { bpm: 96 });
		await Promise.resolve();
		stop();

		expect(seen).toEqual([96]);
	});
});
