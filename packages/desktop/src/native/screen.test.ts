/**
 * Tests for the screen wrappers: the message each sends, how replies map, and that a
 * display change reaches `on("screen", …)`.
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
import * as screen from "./screen.js";

/** The stub each test installs, removed after it. */
const STUB: { native?: NativeStub } = {};

afterEach(() => STUB.native?.restore());

/** A built-in Retina display with the menu bar. */
const BUILT_IN: screen.Display = {
	id: 1,
	name: "Built-in Retina Display",
	frame: { x: 0, y: 0, width: 1512, height: 982 },
	visibleFrame: { x: 0, y: 33, width: 1512, height: 949 },
	scale: 2,
	main: true,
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
