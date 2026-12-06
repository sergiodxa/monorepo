/**
 * Tests for the `dialogs` wrapper: the message each function sends Swift, and that a
 * cancelled panel is a successful `null` rather than an error.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isFailure, isSuccess } from "@sdxc/result";
import { afterEach, describe, expect, test } from "vitest";

import type { NativeStub } from "../test.js";

import { stubNative } from "../test.js";

import { message, openFile, saveFile } from "./dialogs.js";

/** The stubs each test installs, removed after it. */
const STUBS: NativeStub[] = [];

afterEach(() => {
	for (let stub of STUBS.splice(0)) stub.restore();
});

describe("dialogs", () => {
	test("openFile sends its options and answers the chosen paths", async () => {
		let native = stubNative({ "dialogs.openFile": { value: ["/tmp/a.md", "/tmp/b.md"] } });
		STUBS.push(native);
		let result = await openFile({ multiple: true, extensions: ["md"], directory: "~/Documents" });

		expect(isSuccess(result) && result.data).toEqual(["/tmp/a.md", "/tmp/b.md"]);
		expect(native.calls).toEqual([
			{
				module: "dialogs",
				method: "openFile",
				args: { multiple: true, extensions: ["md"], directory: "~/Documents" },
			},
		]);
	});

	test("a cancelled panel succeeds with null", async () => {
		STUBS.push(
			stubNative({
				"dialogs.openFile": { value: null },
				"dialogs.saveFile": { value: null },
			}),
		);
		let opened = await openFile();
		let saved = await saveFile({ defaultName: "note.md" });

		expect(isSuccess(opened) && opened.data).toBeNull();
		expect(isSuccess(saved) && saved.data).toBeNull();
	});

	test("message answers the button pressed and the checkbox", async () => {
		let native = stubNative({ "dialogs.message": { value: { button: 1, suppressed: true } } });
		STUBS.push(native);
		let result = await message({
			message: "Delete note?",
			style: "warning",
			buttons: ["Cancel", "Delete"],
			suppressible: "Don't ask again",
		});

		expect(isSuccess(result) && result.data).toEqual({ button: 1, suppressed: true });
		expect(native.calls[0]?.args).toEqual({
			message: "Delete note?",
			style: "warning",
			buttons: ["Cancel", "Delete"],
			suppressible: "Don't ask again",
		});
	});

	test("message answers invalid for what Swift rejects", async () => {
		STUBS.push(stubNative({ "dialogs.message": { error: { code: "invalid" } } }));
		let result = await message({ message: "" });

		expect(isFailure(result) && result.error.code).toBe("invalid");
	});
});
