/**
 * Tests for the clipboard wrappers: the message each sends and how replies map.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isFailure, isSuccess } from "@sdxc/result";
import { afterEach, describe, expect, test } from "vitest";

import type { NativeStub } from "../test.js";

import { stubNative } from "../test.js";

import * as clipboard from "./clipboard.js";

/** The stub each test installs, removed after it. */
const STUB: { native?: NativeStub } = {};

afterEach(() => STUB.native?.restore());

describe("clipboard", () => {
	test("reads text, answering null for an empty clipboard", async () => {
		let native = stubNative({ "clipboard.readText": { value: null } });
		STUB.native = native;
		let result = await clipboard.readText();

		expect(isSuccess(result) && result.data).toBeNull();
		expect(native.calls).toEqual([{ module: "clipboard", method: "readText", args: {} }]);
	});

	test("writes every format of one copy in a single call", async () => {
		let native = stubNative({ "clipboard.write": {} });
		STUB.native = native;
		await clipboard.write({
			text: "hi",
			html: "<b>hi</b>",
			image: "iVBORw0KGgo=",
			files: ["~/a.txt"],
		});

		expect(native.calls).toEqual([
			{
				module: "clipboard",
				method: "write",
				args: { text: "hi", html: "<b>hi</b>", image: "iVBORw0KGgo=", files: ["~/a.txt"] },
			},
		]);
	});

	test("leaves out formats given as undefined, and writeText writes text alone", async () => {
		let native = stubNative({ "clipboard.write": {} });
		STUB.native = native;
		await clipboard.write({ html: "<b>hi</b>", text: undefined });
		await clipboard.writeText("hi");

		expect(native.calls.map((message) => message.args)).toEqual([
			{ html: "<b>hi</b>" },
			{ text: "hi" },
		]);
	});

	test("answers the change count and a refused image", async () => {
		STUB.native = stubNative({
			"clipboard.changeCount": { value: 42 },
			"clipboard.write": { error: { code: "invalid" } },
		});
		let count = await clipboard.changeCount();
		let image = await clipboard.write({ image: "/9j/4AAQ" });

		expect(isSuccess(count) && count.data).toBe(42);
		expect(isFailure(image) && image.error.code).toBe("invalid");
	});

	test("answers the formats and files on the clipboard", async () => {
		STUB.native = stubNative({
			"clipboard.formats": { value: ["text", "files"] },
			"clipboard.readFiles": { value: ["/Users/me/a.txt"] },
		});
		let formats = await clipboard.formats();
		let files = await clipboard.readFiles();

		expect(isSuccess(formats) && formats.data).toEqual(["text", "files"]);
		expect(isSuccess(files) && files.data).toEqual(["/Users/me/a.txt"]);
	});

	test("sends readHTML, readImage and clear with no arguments", async () => {
		let native = stubNative({
			"clipboard.readHTML": { value: "<p>x</p>" },
			"clipboard.readImage": { value: "AAAA" },
			"clipboard.clear": {},
		});
		STUB.native = native;
		let html = await clipboard.readHTML();
		let image = await clipboard.readImage();
		await clipboard.clear();

		expect([isSuccess(html) && html.data, isSuccess(image) && image.data]).toEqual([
			"<p>x</p>",
			"AAAA",
		]);
		expect(native.calls.map((message) => message.method)).toEqual([
			"readHTML",
			"readImage",
			"clear",
		]);
	});
});
