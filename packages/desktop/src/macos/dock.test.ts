/**
 * Tests for the dock wrappers: the message each sends, the values refused before Swift,
 * and how a bounce's signal reaches Swift as a cancel.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isFailure, isSuccess } from "@sdxc/result";
import { afterEach, describe, expect, test } from "vitest";

import type { NativeStub } from "../test.js";

import { stubNative } from "../test.js";

import * as dock from "./dock.js";
import * as files from "./files.js";

/** The stub each test installs, removed after it. */
const STUB: { native?: NativeStub } = {};

afterEach(() => STUB.native?.restore());

describe("dock", () => {
	test("sends text labels as given and clears for empty text and null", async () => {
		let native = stubNative({ "dock.setBadge": {} });
		STUB.native = native;
		await dock.setBadge("new");
		await dock.setBadge("");
		await dock.setBadge(null);

		expect(native.calls.map((message) => message.args)).toEqual([
			{ label: "new" },
			{ label: null },
			{ label: null },
		]);
	});

	test("rounds a badge count and clears it at zero or below", async () => {
		let native = stubNative({ "dock.setBadge": {} });
		STUB.native = native;
		await dock.setBadge(3);
		await dock.setBadge(2.6);
		await dock.setBadge(0);
		await dock.setBadge(-1);

		expect(native.calls.map((message) => message.args)).toEqual([
			{ label: 3 },
			{ label: 3 },
			{ label: null },
			{ label: null },
		]);
	});

	test("refuses a badge count that is not finite without reaching Swift", async () => {
		let native = stubNative({ "dock.setBadge": {} });
		STUB.native = native;
		let set = await dock.setBadge(Number.NaN);

		expect(isFailure(set) && set.error.code).toBe("invalid");
		expect(native.calls).toEqual([]);
	});

	test("bounces and cancels the bounce when the signal aborts", async () => {
		let native = stubNative({ "dock.bounce": {}, "dock.cancel": {} });
		STUB.native = native;
		let controller = new AbortController();
		let bounced = await dock.bounce({ critical: true, signal: controller.signal });
		controller.abort();

		expect(isSuccess(bounced)).toBe(true);
		let [bounce, cancel] = native.calls;
		expect(bounce?.args).toMatchObject({ critical: true });
		expect(cancel?.method).toBe("cancel");
		expect(cancel?.args.callId).toBe(bounce?.args.callId);
	});

	test("bounces once by default and skips Swift for an aborted signal", async () => {
		let native = stubNative({ "dock.bounce": {} });
		STUB.native = native;
		await dock.bounce();
		let skipped = await dock.bounce({ signal: AbortSignal.abort() });

		expect(native.calls.map((message) => message.args)).toEqual([{ critical: false }]);
		expect(isFailure(skipped) && skipped.error.code).toBe("aborted");
	});

	test("sends the progress fraction, indeterminate progress, and null to remove it", async () => {
		let native = stubNative({ "dock.setProgress": {} });
		STUB.native = native;
		await dock.setProgress(0.5);
		await dock.setProgress("indeterminate");
		await dock.setProgress(null);

		expect(native.calls.map((message) => message.args)).toEqual([
			{ fraction: 0.5 },
			{ indeterminate: true },
			{ fraction: null },
		]);
	});

	test("refuses a progress fraction that is not finite, which JSON would send as null", async () => {
		let native = stubNative({ "dock.setProgress": {} });
		STUB.native = native;
		let nan = await dock.setProgress(Number.NaN);
		let infinite = await dock.setProgress(Number.POSITIVE_INFINITY);

		expect(isFailure(nan) && nan.error.code).toBe("invalid");
		expect(isFailure(infinite) && infinite.error.code).toBe("invalid");
		expect(native.calls).toEqual([]);
	});

	test("sends an icon's bytes as base64, a file as its path, and null to restore", async () => {
		let native = stubNative({ "dock.setIcon": {} });
		STUB.native = native;
		await dock.setIcon(new Uint8Array([137, 80, 78, 71]));
		await dock.setIcon(new Blob([new Uint8Array([137, 80, 78, 71])]));
		await dock.setIcon(files.file("~/icon.png"));
		await dock.setIcon(null);

		expect(native.calls.map((message) => message.args)).toEqual([
			{ data: "iVBORw==" },
			{ data: "iVBORw==" },
			{ path: "~/icon.png" },
			{},
		]);
	});

	test("refuses a used response body as an icon", async () => {
		let native = stubNative({ "dock.setIcon": {} });
		STUB.native = native;
		let response = new Response("used");
		await response.text();
		let set = await dock.setIcon(response);

		expect(isFailure(set) && set.error.code).toBe("invalid");
		expect(native.calls).toEqual([]);
	});

	test("sends menu items, and null to restore the config's menu", async () => {
		let native = stubNative({ "dock.setMenu": {} });
		STUB.native = native;
		await dock.setMenu([{ type: "command", command: "newNote" }, { type: "separator" }]);
		await dock.setMenu(null);

		expect(native.calls.map((message) => message.args)).toEqual([
			{ items: [{ type: "command", command: "newNote" }, { type: "separator" }] },
			{ items: null },
		]);
	});
});
