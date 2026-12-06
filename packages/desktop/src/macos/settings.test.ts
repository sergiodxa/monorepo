/**
 * Tests for the `settings` module wrappers and `typedSettings()`: the messages they send,
 * the values and failures they answer, and the types a config gives them.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Result } from "@sdxc/result";

import { isFailure, isSuccess } from "@sdxc/result";
import { afterEach, describe, expect, expectTypeOf, test } from "vitest";

import { defineApp } from "../config.js";
import { stubNative } from "../test.js";

import type { NativeError } from "./call.js";

import * as settings from "./settings.js";

/** The stub each test installs, removed after it. */
const STUB: { restore?: () => void } = {};

/** A config with one setting of each kind. */
const APP = defineApp({
	name: "Notes",
	identifier: "com.example.notes",
	settings: (setting) => ({
		sync: setting.toggle({ label: "Sync", default: true }),
		author: setting.text({ label: "Author", default: "" }),
		theme: setting.select({
			label: "Theme",
			default: "system",
			options: [
				{ value: "system", label: "System" },
				{ value: "dark", label: "Dark" },
			],
		}),
		fontSize: setting.number({ label: "Font size", default: 14, min: 10, max: 24 }),
	}),
});

afterEach(() => STUB.restore?.());

describe("settings", () => {
	test("reads one value and all of them", async () => {
		let native = stubNative({
			"settings.get": { value: "dark" },
			"settings.all": { value: { theme: "dark", sync: true } },
		});
		STUB.restore = () => native.restore();
		let one = await settings.get<string>("theme");
		let every = await settings.all();

		expect(isSuccess(one) && one.data).toBe("dark");
		expect(isSuccess(every) && every.data).toEqual({ theme: "dark", sync: true });
		expect(native.calls).toEqual([
			{ module: "settings", method: "get", args: { key: "theme" } },
			{ module: "settings", method: "all", args: {} },
		]);
	});

	test("sends set, reset and open with their arguments", async () => {
		let done = { value: undefined };
		let native = stubNative({
			"settings.set": done,
			"settings.reset": done,
			"settings.open": done,
		});
		STUB.restore = () => native.restore();
		await settings.set("fontSize", 16);
		await settings.reset("fontSize");
		await settings.reset();
		await settings.open();

		expect(native.calls.map(({ method, args }) => [method, args])).toEqual([
			["set", { key: "fontSize", value: 16 }],
			["reset", { key: "fontSize" }],
			["reset", {}],
			["open", {}],
		]);
	});

	test("answers invalid for a value the config rejects", async () => {
		let native = stubNative({
			"settings.set": { error: { code: "invalid", message: "Theme is one of system, dark." } },
		});
		STUB.restore = () => native.restore();
		let result = await settings.set("theme", "sepia");

		expect(isFailure(result) && result.error.code).toBe("invalid");
	});
});

describe("typedSettings", () => {
	test("calls the same methods with keys and values typed from the config", async () => {
		let native = stubNative({
			"settings.get": { value: 14 },
			"settings.set": { value: undefined },
		});
		STUB.restore = () => native.restore();
		let typed = settings.typedSettings<typeof APP>();
		let size = await typed.get("fontSize");
		await typed.set("sync", false);

		expect(isSuccess(size) && size.data).toBe(14);
		expect(native.calls.map(({ method, args }) => [method, args])).toEqual([
			["get", { key: "fontSize" }],
			["set", { key: "sync", value: false }],
		]);
		expectTypeOf<ReturnType<typeof typed.get<"fontSize">>>().toEqualTypeOf<
			Promise<Result<number, NativeError>>
		>();
		expectTypeOf<ReturnType<typeof typed.get<"sync">>>().toEqualTypeOf<
			Promise<Result<boolean, NativeError>>
		>();
		expectTypeOf<ReturnType<typeof typed.get<"theme">>>().toEqualTypeOf<
			Promise<Result<string, NativeError>>
		>();
		expectTypeOf<Parameters<typeof typed.reset>[0]>().toEqualTypeOf<
			"sync" | "author" | "theme" | "fontSize" | undefined
		>();
	});
});
