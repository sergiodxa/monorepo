/**
 * Tests for the dock wrappers: the message each sends and how replies map.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isSuccess } from "@sdxc/result";
import { afterEach, describe, expect, test } from "vitest";

import type { NativeStub } from "../test.js";

import { stubNative } from "../test.js";

import * as dock from "./dock.js";

/** The stub each test installs, removed after it. */
const STUB: { native?: NativeStub } = {};

afterEach(() => STUB.native?.restore());

describe("dock", () => {
	test("sends badge labels as given, null included", async () => {
		let native = stubNative({ "dock.setBadge": {}, "dock.badge": { value: "3" } });
		STUB.native = native;
		await dock.setBadge(3);
		await dock.setBadge("new");
		await dock.setBadge(null);
		let badge = await dock.badge();

		expect(native.calls.slice(0, 3).map((message) => message.args)).toEqual([
			{ label: 3 },
			{ label: "new" },
			{ label: null },
		]);
		expect(isSuccess(badge) && badge.data).toBe("3");
	});

	test("answers the bounce id and cancels it", async () => {
		let native = stubNative({ "dock.bounce": { value: 7 }, "dock.cancelBounce": {} });
		STUB.native = native;
		let id = await dock.bounce({ critical: true });
		await dock.cancelBounce(7);

		expect(isSuccess(id) && id.data).toBe(7);
		expect(native.calls.map((message) => message.args)).toEqual([{ critical: true }, { id: 7 }]);
	});

	test("sends the progress fraction, and null to remove it", async () => {
		let native = stubNative({ "dock.setProgress": {} });
		STUB.native = native;
		await dock.setProgress(0.5);
		await dock.setProgress(null);

		expect(native.calls.map((message) => message.args)).toEqual([
			{ fraction: 0.5 },
			{ fraction: null },
		]);
	});

	test("sends a replacement icon, and null to restore the bundle's", async () => {
		let native = stubNative({ "dock.setIcon": {} });
		STUB.native = native;
		await dock.setIcon("iVBORw0KGgo=");
		await dock.setIcon(null);

		expect(native.calls.map((message) => message.args)).toEqual([
			{ png: "iVBORw0KGgo=" },
			{ png: null },
		]);
	});
});
