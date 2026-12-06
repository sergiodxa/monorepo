/**
 * Tests for the spotlight wrappers: what each index call sends for its domain, how items
 * encode their thumbnail, date and expiry, and how a refused item maps.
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
	test("set sends the domain and every item, encoding thumbnail and date", async () => {
		let native = stubNative({ "spotlight.set": {} });
		STUB.native = native;
		let search = spotlight.createIndex({ domain: "notes" });
		let result = await search.set([
			{
				id: "1",
				title: "Groceries",
				description: "Milk",
				keywords: ["food"],
				path: "/notes/1",
				thumbnail: new Uint8Array([1, 2, 3]),
				modifiedAt: new Date("2026-12-06T10:00:00.000Z"),
			},
			{ id: "2", title: "Ideas", path: "/notes/2" },
		]);

		expect(isSuccess(result)).toBe(true);
		expect(native.calls).toEqual([
			{
				module: "spotlight",
				method: "set",
				args: {
					domain: "notes",
					items: [
						{
							id: "1",
							title: "Groceries",
							description: "Milk",
							keywords: ["food"],
							path: "/notes/1",
							thumbnail: "AQID",
							modifiedAt: "2026-12-06T10:00:00.000Z",
						},
						{ id: "2", title: "Ideas", path: "/notes/2" },
					],
				},
			},
		]);
	});

	test("expiresIn sends the duration in milliseconds with set and replace", async () => {
		let native = stubNative({ "spotlight.set": {}, "spotlight.replace": {} });
		STUB.native = native;
		let search = spotlight.createIndex({ domain: "notes", expiresIn: "2 days" });
		await search.set([]);
		await search.replace([]);

		expect(native.calls.map(({ args }) => args.expiresIn)).toEqual([172_800_000, 172_800_000]);
	});

	test("set maps an item with a protocol-relative path to invalid", async () => {
		STUB.native = stubNative({ "spotlight.set": { error: { code: "invalid" } } });
		let result = await spotlight
			.createIndex({ domain: "notes" })
			.set([{ id: "1", title: "x", path: "//evil.example/x" }]);

		expect(isFailure(result) && result.error.code).toBe("invalid");
	});

	test("delete, replace and clear act on the index's domain, and clear() on all", async () => {
		let native = stubNative({
			"spotlight.delete": {},
			"spotlight.replace": {},
			"spotlight.clear": {},
		});
		STUB.native = native;
		let search = spotlight.createIndex({ domain: "notes" });
		await search.delete(["1", "2"]);
		await search.replace([{ id: "3", title: "New", path: "/notes/3" }]);
		await search.clear();
		await spotlight.clear();

		expect(native.calls.map(({ method, args }) => [method, args])).toEqual([
			["delete", { domain: "notes", ids: ["1", "2"] }],
			["replace", { domain: "notes", items: [{ id: "3", title: "New", path: "/notes/3" }] }],
			["clear", { domain: "notes" }],
			["clear", {}],
		]);
	});
});
