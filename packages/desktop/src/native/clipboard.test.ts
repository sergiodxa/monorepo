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

	test("sends the text, html and image it writes", async () => {
		let native = stubNative({
			"clipboard.writeText": {},
			"clipboard.writeHTML": {},
			"clipboard.writeImage": {},
		});
		STUB.native = native;
		await clipboard.writeText("hi");
		await clipboard.writeHTML("<b>hi</b>");
		await clipboard.writeHTML("<b>hi</b>", "hi");
		await clipboard.writeImage("iVBORw0KGgo=");

		expect(native.calls.map((message) => message.args)).toEqual([
			{ text: "hi" },
			{ html: "<b>hi</b>" },
			{ html: "<b>hi</b>", text: "hi" },
			{ png: "iVBORw0KGgo=" },
		]);
	});

	test("answers the change count and a refused image", async () => {
		STUB.native = stubNative({
			"clipboard.changeCount": { value: 42 },
			"clipboard.writeImage": { error: { code: "invalid" } },
		});
		let count = await clipboard.changeCount();
		let image = await clipboard.writeImage("nope");

		expect(isSuccess(count) && count.data).toBe(42);
		expect(isFailure(image) && image.error.code).toBe("invalid");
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
