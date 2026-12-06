/**
 * Tests for the spotlight wrappers: the items, ids and domain each call sends, and how
 * a refused item maps.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isFailure, isSuccess } from "@sdxc/result";
import { afterEach, describe, expect, test } from "vitest";

import type { NativeStub } from "../test.js";

import { stubNative } from "../test.js";

import * as spotlight from "./spotlight.js";

/** The stub each test installs, removed after it. */
const STUB: { native?: NativeStub } = {};

afterEach(() => STUB.native?.restore());

describe("spotlight", () => {
	test("index sends every item", async () => {
		let native = stubNative({ "spotlight.index": {} });
		STUB.native = native;
		let items: spotlight.SpotlightItem[] = [
			{ id: "1", title: "Groceries", description: "Milk", path: "/notes/1", domain: "notes" },
			{ id: "2", title: "Ideas", keywords: ["app"], path: "/notes/2" },
		];
		let result = await spotlight.index(items);

		expect(isSuccess(result)).toBe(true);
		expect(native.calls).toEqual([{ module: "spotlight", method: "index", args: { items } }]);
	});

	test("index maps an item without a path to invalid", async () => {
		STUB.native = stubNative({ "spotlight.index": { error: { code: "invalid" } } });
		let result = await spotlight.index([{ id: "1", title: "x", path: "notes" }]);

		expect(isFailure(result) && result.error.code).toBe("invalid");
	});

	test("remove sends ids, and removeAll a domain only when given", async () => {
		let native = stubNative({ "spotlight.remove": {}, "spotlight.removeAll": {} });
		STUB.native = native;
		await spotlight.remove(["1", "2"]);
		await spotlight.removeAll("notes");
		await spotlight.removeAll();

		expect(native.calls.map(({ method, args }) => [method, args])).toEqual([
			["remove", { ids: ["1", "2"] }],
			["removeAll", { domain: "notes" }],
			["removeAll", {}],
		]);
	});
});
