/**
 * Tests for the `shortcuts` module wrappers: the message each function sends Swift, and
 * how a combination another app holds, or one that does not parse, comes back.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isFailure, isSuccess } from "@sdxc/result";
import { afterEach, describe, expect, test } from "vitest";

import { stubNative } from "../test.js";

import * as shortcuts from "./shortcuts.js";

/** The stub each test installs, removed after it. */
const STUB: { restore?: () => void } = {};

afterEach(() => STUB.restore?.());

describe("shortcuts", () => {
	test("sends each call with its arguments", async () => {
		let done = { value: undefined };
		let native = stubNative({
			"shortcuts.register": done,
			"shortcuts.unregister": done,
			"shortcuts.unregisterAll": done,
		});
		STUB.restore = () => native.restore();
		let results = await Promise.all([
			shortcuts.register("cmd+shift+space", "quick-capture"),
			shortcuts.unregister("cmd+shift+space"),
			shortcuts.unregisterAll(),
		]);

		expect(results.every(isSuccess)).toBe(true);
		expect(native.calls.map(({ method, args }) => [method, args])).toEqual([
			["register", { shortcut: "cmd+shift+space", command: "quick-capture" }],
			["unregister", { shortcut: "cmd+shift+space" }],
			["unregisterAll", {}],
		]);
	});

	test("answers taken for a combination another app holds", async () => {
		let native = stubNative({
			"shortcuts.register": { error: { code: "taken", message: "In use" } },
		});
		STUB.restore = () => native.restore();
		let result = await shortcuts.register("cmd+space", "search");

		expect(isFailure(result) && result.error.code).toBe("taken");
	});

	test("answers invalid for a shortcut that does not parse", async () => {
		let native = stubNative({
			"shortcuts.register": { error: { code: "invalid", message: "Cannot read" } },
		});
		STUB.restore = () => native.restore();
		let result = await shortcuts.register("hyper+nope", "search");

		expect(isFailure(result) && result.error.code).toBe("invalid");
	});

	test("fails with unavailable outside the app", async () => {
		let result = await shortcuts.unregisterAll();

		expect(isFailure(result) && result.error.code).toBe("unavailable");
	});
});
