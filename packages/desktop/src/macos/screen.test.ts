/**
 * Tests for the screen wrappers: the message each sends, how replies map, that a capture
 * answers bytes and stops on abort, and that a display change reaches `on("screen", …)`.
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
import * as screen from "./screen.js";

/** The stub each test installs, removed after it. */
const STUB: { native?: NativeStub } = {};

afterEach(() => STUB.native?.restore());

/** A built-in Retina display with the menu bar. */
const BUILT_IN: screen.Display = {
	id: "37D8832A-2D66-02CA-B9F7-8F30A301B230",
	name: "Built-in Retina Display",
	frame: { x: 0, y: 0, width: 1512, height: 982 },
	visibleFrame: { x: 0, y: 33, width: 1512, height: 949 },
	scale: 2,
	primary: true,
	main: true,
	internal: true,
	refreshRate: 120,
};

describe("screen", () => {
	test("displays answers every display", async () => {
		let native = stubNative({ "screen.displays": { value: [BUILT_IN] } });
		STUB.native = native;
		let result = await screen.displays();

		expect(isSuccess(result) && result.data).toEqual([BUILT_IN]);
		expect(native.calls).toEqual([{ module: "screen", method: "displays", args: {} }]);
	});

	test("cursor answers the pointer's position", async () => {
		STUB.native = stubNative({ "screen.cursor": { value: { x: 10, y: 20 } } });
		let result = await screen.cursor();

		expect(isSuccess(result) && result.data).toEqual({ x: 10, y: 20 });
	});

	test("displayAt sends the point and answers the display under it", async () => {
		let native = stubNative({ "screen.displayAt": { value: BUILT_IN } });
		STUB.native = native;
		let result = await screen.displayAt({ x: 100, y: 200 });

		expect(isSuccess(result) && result.data).toEqual(BUILT_IN);
		expect(native.calls[0]?.args).toEqual({ x: 100, y: 200 });
	});

	test("displayAt answers null off every display", async () => {
		STUB.native = stubNative({ "screen.displayAt": { value: null } });
		let result = await screen.displayAt({ x: -5000, y: 0 });

		expect(isSuccess(result) && result.data).toBeNull();
	});

	test("capture sends the display and rect and answers the PNG bytes", async () => {
		let native = stubNative({ "screen.capture": { value: "iVBORw==" } });
		STUB.native = native;
		let rect = { x: 10, y: 20, width: 300, height: 200 };
		let result = await screen.capture({ display: BUILT_IN.id, rect });

		expect(isSuccess(result) && [...result.data]).toEqual([0x89, 0x50, 0x4e, 0x47]);
		expect(native.calls[0]?.args).toEqual({ display: BUILT_IN.id, rect });
	});

	test("capture passes a denied permission through", async () => {
		STUB.native = stubNative({
			"screen.capture": { error: { code: "denied", message: "No Screen Recording." } },
		});
		let result = await screen.capture();

		expect(isFailure(result) && result.error.code).toBe("denied");
	});

	test("aborting a capture cancels it by its callId", async () => {
		let controller = new AbortController();
		let native = stubNative({
			"screen.capture": () => new Promise(() => controller.abort()),
			"screen.cancel": { value: null },
		});
		STUB.native = native;
		let result = await screen.capture({ signal: controller.signal });

		expect(isFailure(result) && result.error.code).toBe("aborted");
		expect(native.calls[1]?.method).toBe("cancel");
		expect(native.calls[1]?.args.callId).toBe(native.calls[0]?.args.callId);
	});

	test("fails with unavailable outside the app", async () => {
		let result = await screen.displays();

		expect(isFailure(result) && result.error.code).toBe("unavailable");
	});

	test("a display change reaches the screen listeners", async () => {
		let seen: DesktopEvents["screen"][] = [];
		let stop = on("screen", (detail) => seen.push(detail));
		sendEvent("screen", { displays: [BUILT_IN] });
		await Promise.resolve();
		stop();

		expect(seen).toEqual([{ displays: [BUILT_IN] }]);
	});
});

test("capture() answers PNG bytes Response and Blob accept", () => {
	type Png = Extract<Awaited<ReturnType<typeof screen.capture>>, { status: "success" }>["data"];
	expectTypeOf<Png>().toEqualTypeOf<Uint8Array<ArrayBuffer>>();
	expectTypeOf<Png>().toExtend<BodyInit>();
	expectTypeOf<Png>().toExtend<BlobPart>();
});
