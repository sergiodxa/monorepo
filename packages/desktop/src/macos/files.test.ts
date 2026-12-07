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
	test("writes text, bytes and copies with path creation and atomic on by default", async () => {
		let native = stubNative({ "files.write": { value: 2 }, "files.copy": { value: 3 } });
		STUB.native = native;
		let notes = files.file("~/a.txt");
		let written = await notes.write("hi");
		await files.write("~/a.bin", new Uint8Array([0, 1, 2]), { atomic: false, createPath: false });
		await files.write(files.file("~/b.txt"), notes);

		expect(isSuccess(written) && written.data).toBe(2);
		expect(native.calls.map((message) => [message.method, message.args])).toEqual([
			["write", { path: "~/a.txt", text: "hi", atomic: true, createPath: true }],
			["write", { path: "~/a.bin", data: "AAEC", atomic: false, createPath: false }],
			["copy", { from: "~/a.txt", path: "~/b.txt", createPath: true }],
		]);
	});

	test("reads text, JSON, bytes and existence through a handle", async () => {
		STUB.native = stubNative({
			"files.readText": { value: '{"a":1}' },
			"files.read": { value: "aGk=" },
			"files.exists": { value: true },
		});
		let handle = files.file("~/a.json");
		let text = await handle.text();
		let json = await handle.json();
		let bytes = await handle.bytes();
		let exists = await handle.exists();

		expect(handle.name).toBe("~/a.json");
		expect([
			isSuccess(text) && text.data,
			isSuccess(json) && json.data,
			isSuccess(bytes) && [...bytes.data],
			isSuccess(exists) && exists.data,
		]).toEqual(['{"a":1}', { a: 1 }, [104, 105], true]);
	});

	test("fails JSON that does not parse with invalid", async () => {
		STUB.native = stubNative({ "files.readText": { value: "{nope" } });
		let json = await files.file("~/a.json").json();

		expect(isFailure(json) && json.error.code).toBe("invalid");
	});

	test("answers stat dates as Date objects", async () => {
		STUB.native = stubNative({
			"files.stat": {
				value: {
					size: 2,
					created: "2026-12-01T00:00:00.000Z",
					modified: "2026-12-06T00:00:00.000Z",
					type: "file",
				},
			},
		});
		let stat = await files.file("a").stat();

		expect(isSuccess(stat) && stat.data).toEqual({
			size: 2,
			created: new Date("2026-12-01T00:00:00.000Z"),
			modified: new Date("2026-12-06T00:00:00.000Z"),
			type: "file",
		});
	});

	test("sends folder operations with Node's defaults", async () => {
		let native = stubNative({
			"files.mkdir": {},
			"files.readdir": { value: ["a.txt"] },
			"files.rm": {},
			"files.rename": {},
		});
		STUB.native = native;
		await files.mkdir("~/dir");
		await files.mkdir("~/dir/a/b", { recursive: true });
		let names = await files.readdir("~/dir");
		await files.rm("~/dir", { recursive: true, force: true });
		await files.file("~/a.txt").delete();
		await files.rename("~/a.txt", "~/b.txt");

		expect(isSuccess(names) && names.data).toEqual(["a.txt"]);
		expect(native.calls.map((message) => [message.method, message.args])).toEqual([
			["mkdir", { path: "~/dir", recursive: false }],
			["mkdir", { path: "~/dir/a/b", recursive: true }],
			["readdir", { path: "~/dir" }],
			["rm", { path: "~/dir", recursive: true, force: true }],
			["rm", { path: "~/a.txt", recursive: false, force: false }],
			["rename", { from: "~/a.txt", path: "~/b.txt" }],
		]);
	});

	test("answers a missing file as not-found", async () => {
		STUB.native = stubNative({ "files.readText": { error: { code: "not-found" } } });
		let result = await files.file("~/missing.txt").text();

		expect(isFailure(result) && result.error.code).toBe("not-found");
	});

	test("bookmark and resolveBookmark carry bookmark data as bytes", async () => {
		let native = stubNative({
			"files.bookmark": { value: "Ym9vaw==" },
			"files.resolveBookmark": {
				value: { path: "/Users/me/Notes.md", bookmark: "bmV3", stale: true },
			},
		});
		STUB.native = native;
		let saved = await files.bookmark("~/Notes.md");
		let reopened = await files.resolveBookmark(new TextEncoder().encode("book"));

		expect(isSuccess(saved) && new TextDecoder().decode(saved.data)).toBe("book");
		expect(isSuccess(reopened) && reopened.data).toEqual({
			path: "/Users/me/Notes.md",
			bookmark: new TextEncoder().encode("new"),
			stale: true,
		});
		expect(native.calls.map((message) => message.args)).toEqual([
			{ path: "~/Notes.md" },
			{ bookmark: "Ym9vaw==" },
		]);
	});
});
