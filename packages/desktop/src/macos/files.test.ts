/**
 * Tests for the files wrappers: the message each sends and how replies map.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Result } from "@sdxc/result";

import { isFailure, isSuccess } from "@sdxc/result";
import { afterEach, describe, expect, expectTypeOf, test } from "vitest";

import type { NativeStub } from "../test.js";

import { sendEvent, stubNative } from "../test.js";

import type { NativeError } from "./call.js";

import * as files from "./files.js";

/** One `stream` read, matching the module's chunk size. */
const CHUNK = 1024 * 1024;

/** The base64 of the bytes of `content` a `read` call's `start` and `end` name. */
function base64Range(content: Uint8Array, args: Record<string, unknown>): string {
	let slice = content.subarray(Number(args.start ?? 0), Number(args.end ?? content.length));
	let binary = "";
	for (let byte of slice) binary += String.fromCharCode(byte);
	return btoa(binary);
}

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
			["copy", { from: "~/a.txt", path: "~/b.txt", recursive: false }],
		]);
	});

	test("writes ArrayBuffers, views, Blobs and Response bodies as bytes", async () => {
		let native = stubNative({ "files.write": (args) => ({ value: String(args.data).length }) });
		STUB.native = native;
		await files.write("~/a", new Uint8Array([0, 1, 2]).buffer);
		await files.write("~/a", new DataView(new Uint8Array([9, 0, 1, 2, 9]).buffer, 1, 3));
		await files.write("~/a", new Blob([new Uint8Array([0, 1, 2])]));
		await files.write("~/a", new Response(new Uint8Array([0, 1, 2])));

		expect(native.calls.map((message) => message.args.data)).toEqual([
			"AAEC",
			"AAEC",
			"AAEC",
			"AAEC",
		]);
	});

	test("fails a Response body that was already read with invalid", async () => {
		STUB.native = stubNative({ "files.write": { value: 0 } });
		let response = new Response("used");
		await response.text();
		let written = await files.write("~/a", response);

		expect(isFailure(written) && written.error.code).toBe("invalid");
	});

	test("copies a folder only through cp with recursive", async () => {
		let native = stubNative({ "files.copy": {} });
		STUB.native = native;
		let copied = await files.cp("~/Notes", "~/Backup", { recursive: true });
		await files.cp("~/a.txt", "~/b.txt");

		expect(isSuccess(copied)).toBe(true);
		expect(native.calls.map((message) => message.args)).toEqual([
			{ from: "~/Notes", path: "~/Backup", recursive: true },
			{ from: "~/a.txt", path: "~/b.txt", recursive: false },
		]);
	});

	test("names a file's MIME type from its extension", () => {
		expect([
			files.file("~/notes.md").type,
			files.file("~/a/Photo.JPG").type,
			files.file("~/data.json").type,
			files.file("~/archive").type,
			files.file("~/.hidden").type,
			files.file("~/a.png").slice(0, 8).type,
		]).toEqual([
			"text/markdown;charset=utf-8",
			"image/jpeg",
			"application/json;charset=utf-8",
			"application/octet-stream",
			"application/octet-stream",
			"image/png",
		]);
	});

	test("reads a slice as a byte range and decodes its text here", async () => {
		let native = stubNative({ "files.read": { value: "aGk=" } });
		STUB.native = native;
		let handle = files.file("~/a.txt");
		let bytes = await handle.slice(2, 4).bytes();
		let text = await handle.slice(-2).text();

		expect(isSuccess(bytes) && [...bytes.data]).toEqual([104, 105]);
		expect(isSuccess(text) && text.data).toBe("hi");
		expect(native.calls.map((message) => message.args)).toEqual([
			{ path: "~/a.txt", start: 2, end: 4 },
			{ path: "~/a.txt", start: -2 },
		]);
	});

	test("bytes() and stream() are bodies Response and Blob accept", async () => {
		STUB.native = stubNative({ "files.read": { value: "aGk=" } });
		let handle = files.file("~/a.txt");
		let bytes = await handle.bytes();
		let stream = handle.stream();

		expectTypeOf(bytes).toEqualTypeOf<Result<Uint8Array<ArrayBuffer>, NativeError>>();
		expectTypeOf(stream).toEqualTypeOf<ReadableStream<Uint8Array<ArrayBuffer>>>();
		if (isFailure(bytes)) throw bytes.error;
		expect(await new Response(bytes.data).text()).toBe("hi");
		expect(await new Blob([bytes.data]).text()).toBe("hi");
		expect(bytes.data.buffer).toBeInstanceOf(ArrayBuffer);
		await stream.cancel();
	});

	test("fails a slice that cuts through a character with invalid", async () => {
		STUB.native = stubNative({ "files.read": { value: btoa("\xc3") } });
		let text = await files.file("~/a.txt").slice(0, 1).text();

		expect(isFailure(text) && text.error.code).toBe("invalid");
	});

	test("streams a file in 1 MiB reads until a short read", async () => {
		let content = new Uint8Array(CHUNK * 2 + 10).map((_, index) => index % 251);
		let native = stubNative({ "files.read": (args) => ({ value: base64Range(content, args) }) });
		STUB.native = native;
		let streamed = new Uint8Array(
			await new Response(files.file("~/big.bin").stream()).arrayBuffer(),
		);

		expect(streamed).toEqual(content);
		expect(native.calls.map((message) => message.args)).toEqual([
			{ path: "~/big.bin", start: 0, end: CHUNK },
			{ path: "~/big.bin", start: CHUNK, end: CHUNK * 2 },
			{ path: "~/big.bin", start: CHUNK * 2, end: CHUNK * 3 },
		]);
	});

	test("resolves a stream counted from the end with one stat", async () => {
		let content = new Uint8Array([1, 2, 3, 4, 5]);
		let native = stubNative({
			"files.stat": {
				value: {
					size: 5,
					created: "2026-12-01T00:00:00Z",
					modified: "2026-12-01T00:00:00Z",
					type: "file",
				},
			},
			"files.read": (args) => ({ value: base64Range(content, args) }),
		});
		STUB.native = native;
		let stream = files.file("~/a.bin").slice(-3, -1).stream();
		let streamed = new Uint8Array(await new Response(stream).arrayBuffer());

		expect([...streamed]).toEqual([3, 4]);
		expect(native.calls.map((message) => [message.method, message.args])).toEqual([
			["stat", { path: "~/a.bin" }],
			["read", { path: "~/a.bin", start: 2, end: 4 }],
		]);
	});

	test("errors a stream with the read's failure", async () => {
		STUB.native = stubNative({ "files.read": { error: { code: "not-found" } } });
		let reading = new Response(files.file("~/missing").stream()).arrayBuffer();

		await expect(reading).rejects.toMatchObject({ code: "not-found" });
	});

	test("a writer replaces the file on its first flush and appends after", async () => {
		let native = stubNative({ "files.write": { value: 1 } });
		STUB.native = native;
		let writer = files.file("~/out.txt").writer();
		expect(writer.write("a")).toBe(1);
		await writer.flush();
		writer.write(new Uint8Array([98]));
		await writer.end();
		expect(writer.write("ignored")).toBe(0);

		expect(native.calls.map((message) => message.args)).toEqual([
			{ path: "~/out.txt", data: "YQ==", append: false, atomic: false, createPath: true },
			{ path: "~/out.txt", data: "Yg==", append: true, atomic: false, createPath: true },
		]);
	});

	test("an appending writer flushes on its own at the high-water mark", async () => {
		let native = stubNative({ "files.write": { value: 2 } });
		STUB.native = native;
		let writer = files.file("~/app.log").writer({ append: true, highWaterMark: 2 });
		writer.write("a");
		writer.write("b");
		let ended = await writer.end();

		expect(isSuccess(ended) && ended.data).toBe(0);
		expect(native.calls.map((message) => [message.args.data, message.args.append])).toEqual([
			["YWI=", true],
		]);
	});

	test("a writer reports an earlier flush's failure at end", async () => {
		STUB.native = stubNative({ "files.write": { error: { code: "denied" } } });
		let writer = files.file("/System/x").writer({ highWaterMark: 1 });
		writer.write("a");
		writer.write("b");
		let ended = await writer.end();

		expect(isFailure(ended) && ended.error.code).toBe("denied");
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

	test("folder handles check, create and delete only folders", async () => {
		let native = stubNative({
			"files.exists": { value: true },
			"files.mkdir": {},
			"files.rm": {},
			"files.rename": {},
		});
		STUB.native = native;
		let vault = files.dir("~/Vault/");
		await vault.exists();
		await vault.create();
		await vault.delete();
		await vault.file("/plan.md").delete();
		await files.rename("~/a.txt", "~/b.txt");

		expect([vault.dir("assets").name, vault.file("plan.md").name]).toEqual([
			"~/Vault/assets",
			"~/Vault/plan.md",
		]);
		expect(native.calls.map((message) => [message.method, message.args])).toEqual([
			["exists", { path: "~/Vault/", directory: true }],
			["mkdir", { path: "~/Vault/", recursive: true }],
			["rm", { path: "~/Vault/", recursive: true, directory: true }],
			["rm", { path: "~/Vault/plan.md", recursive: false }],
			["rename", { from: "~/a.txt", path: "~/b.txt" }],
		]);
	});

	test("lists a folder page by page with joined paths", async () => {
		let native = stubNative({
			"files.list": {
				value: { entries: [{ path: "a.md", type: "file" }], cursor: "c1" },
			},
			"files.listNext": {
				value: {
					entries: [
						{ path: "sub/b.md", type: "file" },
						{ path: "sub", type: "directory" },
					],
				},
			},
		});
		STUB.native = native;
		let entries = await files.dir("~/Vault").list({ recursive: true });
		let read: files.DirectoryEntry[] = [];
		if (isSuccess(entries)) for await (let entry of entries.data) read.push(entry);

		expect(read).toEqual([
			{ name: "a.md", path: "~/Vault/a.md", type: "file" },
			{ name: "b.md", path: "~/Vault/sub/b.md", type: "file" },
			{ name: "sub", path: "~/Vault/sub", type: "directory" },
		]);
		expect(native.calls.map((message) => [message.method, message.args])).toEqual([
			["list", { path: "~/Vault", recursive: true, hidden: true }],
			["listNext", { path: "~/Vault", cursor: "c1" }],
		]);
	});

	test("closes a listing the loop leaves early", async () => {
		let native = stubNative({
			"files.list": { value: { entries: [{ path: "a", type: "file" }], cursor: "c1" } },
			"files.listClose": {},
		});
		STUB.native = native;
		let entries = await files.dir("~/Vault").list();
		if (isSuccess(entries)) for await (let _entry of entries.data) break;

		expect(native.calls.map((message) => [message.method, message.args])).toEqual([
			["list", { path: "~/Vault", recursive: false, hidden: true }],
			["listClose", { path: "~/Vault", cursor: "c1" }],
		]);
	});

	test("fails to list a missing folder", async () => {
		STUB.native = stubNative({ "files.list": { error: { code: "not-found" } } });
		let entries = await files.dir("~/missing").list();

		expect(isFailure(entries) && entries.error.code).toBe("not-found");
	});

	test("globs files by path inside the folder", async () => {
		let native = stubNative({
			"files.list": {
				value: {
					entries: [
						{ path: "a.md", type: "file" },
						{ path: "b.txt", type: "file" },
						{ path: "c.png", type: "file" },
						{ path: "notes", type: "directory" },
						{ path: "notes/d.md", type: "file" },
						{ path: "notes/deep/e.md", type: "file" },
						{ path: "notes/f[1].md", type: "file" },
					],
				},
			},
		});
		STUB.native = native;
		let vault = files.dir("~/Vault");
		let collect = async (pattern: string) => {
			let found: string[] = [];
			let paths = await vault.glob(pattern);
			if (isSuccess(paths)) for await (let path of paths.data) found.push(path);
			return found;
		};

		expect(await collect("**/*.{md,txt}")).toEqual([
			"~/Vault/a.md",
			"~/Vault/b.txt",
			"~/Vault/notes/d.md",
			"~/Vault/notes/deep/e.md",
			"~/Vault/notes/f[1].md",
		]);
		expect(await collect("notes/?.md")).toEqual(["~/Vault/notes/d.md"]);
		expect(await collect("*.[!m]*")).toEqual(["~/Vault/b.txt", "~/Vault/c.png"]);
		expect(native.calls.map((message) => message.args)).toEqual([
			{ path: "~/Vault", recursive: true, hidden: false },
			{ path: "~/Vault", recursive: true, hidden: false },
			{ path: "~/Vault", recursive: false, hidden: false },
		]);
	});

	test("yields watch changes until the folder is gone", async () => {
		let native = stubNative({ "files.watch": {} });
		STUB.native = native;
		let changes = await files.dir("~/Vault").watch({ recursive: true, latency: 50 });
		let id = String(native.calls[0]?.args.id);
		let created = { type: "create", path: "/Users/me/Vault/a.md", kind: "file" };
		let removed = { type: "delete", path: "/Users/me/Vault", kind: "directory" };
		sendEvent("files", { id: "other", changes: [removed] });
		sendEvent("files", { id, changes: [created] });
		sendEvent("files", { id, changes: [removed], ended: true });
		let read: files.FileChange[] = [];
		if (isSuccess(changes)) for await (let change of changes.data) read.push(change);

		expect(read).toEqual([created, removed]);
		expect(native.calls[0]?.args).toMatchObject({ path: "~/Vault", recursive: true, latency: 50 });
	});

	test("ends a watch when its signal aborts and cancels it in Swift", async () => {
		let native = stubNative({ "files.watch": {}, "files.cancel": {} });
		STUB.native = native;
		let controller = new AbortController();
		let changes = await files.file("~/Vault/plan.md").watch({ signal: controller.signal });
		controller.abort();
		let read: files.FileChange[] = [];
		if (isSuccess(changes)) for await (let change of changes.data) read.push(change);

		expect(read).toEqual([]);
		expect(native.calls.map((message) => message.method)).toEqual(["watch", "cancel"]);
		expect(native.calls[0]?.args).toMatchObject({ path: "~/Vault/plan.md", recursive: false });
	});

	test("fails to watch a folder that covers too much", async () => {
		STUB.native = stubNative({ "files.watch": { error: { code: "invalid" } } });
		let changes = await files.dir("~").watch({ recursive: true });

		expect(isFailure(changes) && changes.error.code).toBe("invalid");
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
