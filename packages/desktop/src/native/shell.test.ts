/**
 * Tests for the shell wrappers: the message each sends and how replies map.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isFailure, isSuccess } from "@sdxc/result";
import { afterEach, describe, expect, test } from "vitest";

import type { NativeStub } from "../test.js";

import { stubNative } from "../test.js";

import * as shell from "./shell.js";

/** The stub each test installs, removed after it. */
const STUB: { native?: NativeStub } = {};

afterEach(() => STUB.native?.restore());

describe("shell", () => {
	test("sends a URL object as its string", async () => {
		let native = stubNative({ "shell.openExternal": {} });
		STUB.native = native;
		await shell.openExternal(new URL("https://sdxc.dev"));

		expect(native.calls[0]?.args).toEqual({ url: "https://sdxc.dev/" });
	});

	test("sends paths to open, reveal and trash, answering the trashed path", async () => {
		let native = stubNative({
			"shell.openPath": {},
			"shell.showInFinder": {},
			"shell.trash": { value: "/Users/me/.Trash/a.txt" },
			"shell.beep": {},
		});
		STUB.native = native;
		await shell.openPath("~/a.txt");
		await shell.showInFinder(["~/a.txt", "~/b.txt"]);
		let trashed = await shell.trash("~/a.txt");
		await shell.beep();

		expect(native.calls.map((message) => [message.method, message.args])).toEqual([
			["openPath", { path: "~/a.txt" }],
			["showInFinder", { paths: ["~/a.txt", "~/b.txt"] }],
			["trash", { path: "~/a.txt" }],
			["beep", {}],
		]);
		expect(isSuccess(trashed) && trashed.data).toBe("/Users/me/.Trash/a.txt");
	});

	test("answers a refused file URL as invalid", async () => {
		STUB.native = stubNative({ "shell.openExternal": { error: { code: "invalid" } } });
		let result = await shell.openExternal("file:///etc/hosts");

		expect(isFailure(result) && result.error.code).toBe("invalid");
	});
});
