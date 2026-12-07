/**
 * Tests for the Quick Look wrappers: the message each sends and how replies map.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isFailure } from "@sdxc/result";
import { afterEach, describe, expect, test } from "vitest";

import type { NativeStub } from "../test.js";

import { stubNative } from "../test.js";

import * as quickLook from "./quick-look.js";

/** The stub each test installs, removed after it. */
const STUB: { native?: NativeStub } = {};

afterEach(() => STUB.native?.restore());

describe("quickLook", () => {
	test("previews files from an index and closes the panel", async () => {
		let native = stubNative({ "quickLook.preview": {}, "quickLook.close": {} });
		STUB.native = native;
		await quickLook.preview(["~/a.png", "~/b.pdf"], { index: 1 });
		await quickLook.close();

		expect(native.calls).toEqual([
			{ module: "quickLook", method: "preview", args: { paths: ["~/a.png", "~/b.pdf"], index: 1 } },
			{ module: "quickLook", method: "close", args: {} },
		]);
	});

	test("wraps a single path in a list", async () => {
		let native = stubNative({ "quickLook.preview": {} });
		STUB.native = native;
		await quickLook.preview("~/a.png");

		expect(native.calls).toEqual([
			{ module: "quickLook", method: "preview", args: { paths: ["~/a.png"] } },
		]);
	});

	test.each([-1, 2, 0.5])("fails invalid for index %s without calling the host", async (index) => {
		let native = stubNative({ "quickLook.preview": {} });
		STUB.native = native;
		let result = await quickLook.preview(["~/a.png", "~/b.pdf"], { index });

		expect(isFailure(result) && result.error.code).toBe("invalid");
		expect(native.calls).toEqual([]);
	});

	test("answers not-found for a missing file", async () => {
		STUB.native = stubNative({ "quickLook.preview": { error: { code: "not-found" } } });
		let result = await quickLook.preview(["/missing.png"]);

		expect(isFailure(result) && result.error.code).toBe("not-found");
	});
});
