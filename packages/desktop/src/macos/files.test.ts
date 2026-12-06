/**
 * Tests for the files wrappers: the message each sends and how replies map.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isFailure, isSuccess } from "@sdxc/result";
import { afterEach, describe, expect, test } from "vitest";

import type { NativeStub } from "../test.js";

import { stubNative } from "../test.js";

import * as files from "./files.js";

/** The stub each test installs, removed after it. */
const STUB: { native?: NativeStub } = {};

afterEach(() => STUB.native?.restore());

describe("files", () => {
	test("sends writes with their options", async () => {
		let native = stubNative({
			"files.writeText": {},
			"files.write": {},
			"files.makeDirectory": {},
		});
		STUB.native = native;
		await files.writeText("~/a.txt", "hi");
		await files.writeText("~/a.txt", "hi", { atomic: false });
		await files.write("~/a.bin", "AAEC");
		await files.makeDirectory("~/dir");
		await files.makeDirectory("~/dir", false);

		expect(native.calls.map((message) => message.args)).toEqual([
			{ path: "~/a.txt", text: "hi" },
			{ path: "~/a.txt", text: "hi", atomic: false },
			{ path: "~/a.bin", data: "AAEC" },
			{ path: "~/dir", recursive: true },
			{ path: "~/dir", recursive: false },
		]);
	});

	test("answers reads, stat and listings", async () => {
		STUB.native = stubNative({
			"files.readText": { value: "hi" },
			"files.read": { value: "aGk=" },
			"files.exists": { value: true },
			"files.stat": { value: { size: 2, modified: "2026-12-06T00:00:00Z", directory: false } },
			"files.list": { value: ["a.txt"] },
			"files.remove": {},
		});
		let text = await files.readText("a");
		let bytes = await files.read("a");
		let exists = await files.exists("a");
		let stat = await files.stat("a");
		let names = await files.list("dir");
		let removed = await files.remove("a");

		expect([
			isSuccess(text) && text.data,
			isSuccess(bytes) && bytes.data,
			isSuccess(exists) && exists.data,
			isSuccess(stat) && stat.data,
			isSuccess(names) && names.data,
		]).toEqual([
			"hi",
			"aGk=",
			true,
			{ size: 2, modified: "2026-12-06T00:00:00Z", directory: false },
			["a.txt"],
		]);
		expect(isSuccess(removed)).toBe(true);
	});

	test("answers a missing file as not-found", async () => {
		STUB.native = stubNative({ "files.readText": { error: { code: "not-found" } } });
		let result = await files.readText("~/missing.txt");

		expect(isFailure(result) && result.error.code).toBe("not-found");
	});

	test("bookmark and resolveBookmark carry the path and the base64 data", async () => {
		let resolved: files.ResolvedBookmark = {
			path: "/Users/me/Notes.md",
			bookmark: "Ym9vaw==",
			stale: false,
		};
		let native = stubNative({
			"files.bookmark": { value: "Ym9vaw==" },
			"files.resolveBookmark": { value: resolved },
		});
		STUB.native = native;
		let saved = await files.bookmark("~/Notes.md");
		let reopened = await files.resolveBookmark("Ym9vaw==");

		expect(isSuccess(saved) && saved.data).toBe("Ym9vaw==");
		expect(isSuccess(reopened) && reopened.data).toEqual(resolved);
		expect(native.calls.map((message) => message.args)).toEqual([
			{ path: "~/Notes.md" },
			{ bookmark: "Ym9vaw==" },
		]);
	});
});
