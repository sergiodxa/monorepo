/**
 * Tests for the windows wrappers: the message each sends and how replies map.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isFailure, isSuccess } from "@sdxc/result";
import { afterEach, describe, expect, test } from "vitest";

import type { NativeStub } from "../test.js";

import { stubNative } from "../test.js";

import * as windows from "./windows.js";

/** The stub each test installs, removed after it. */
const STUB: { native?: NativeStub } = {};

afterEach(() => STUB.native?.restore());

describe("windows", () => {
	test("opens a window with its size and title and answers its id", async () => {
		let native = stubNative({ "windows.open": { value: 2 } });
		STUB.native = native;
		let result = await windows.open("/about", { width: 400, height: 300, title: "About" });

		expect(isSuccess(result) && result.data).toBe(2);
		expect(native.calls).toEqual([
			{
				module: "windows",
				method: "open",
				args: { path: "/about", width: 400, height: 300, title: "About" },
			},
		]);
	});

	test("lists the open windows and the current one", async () => {
		let info = { id: 1, title: "Notes", path: "/", focused: true, main: true };
		STUB.native = stubNative({
			"windows.list": { value: [info] },
			"windows.current": { value: 1 },
		});
		let listed = await windows.list();
		let current = await windows.current();

		expect(isSuccess(listed) && listed.data).toEqual([info]);
		expect(isSuccess(current) && current.data).toBe(1);
	});

	test("sends the id with each per-window call", async () => {
		let native = stubNative({
			"windows.focus": {},
			"windows.close": {},
			"windows.setTitle": {},
			"windows.setSize": {},
			"windows.toggleFullScreen": {},
		});
		STUB.native = native;
		await windows.focus(3);
		await windows.close(3);
		await windows.setTitle(3, null);
		await windows.setSize(3, { width: 500, height: 400 });
		await windows.toggleFullScreen(3);

		expect(native.calls.map(({ method, args }) => [method, args])).toEqual([
			["focus", { id: 3 }],
			["close", { id: 3 }],
			["setTitle", { id: 3, title: null }],
			["setSize", { id: 3, width: 500, height: 400 }],
			["toggleFullScreen", { id: 3 }],
		]);
	});

	test("answers not-found for a closed window", async () => {
		STUB.native = stubNative({ "windows.focus": { error: { code: "not-found" } } });
		let result = await windows.focus(9);

		expect(isFailure(result) && result.error.code).toBe("not-found");
	});
});
