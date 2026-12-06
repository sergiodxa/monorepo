/**
 * Tests for the windows wrappers: the message each sends and how replies map.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isFailure, isSuccess } from "@sdxc/result";
import { afterEach, describe, expect, test } from "vitest";

import type { NativeStub } from "../test.js";

import { sendEvent, stubNative } from "../test.js";

import type { DesktopEvents } from "./events.js";

import { on } from "./events.js";
import * as windows from "./windows.js";

/** The stub each test installs, removed after it. */
const STUB: { native?: NativeStub } = {};

afterEach(() => STUB.native?.restore());

describe("windows", () => {
	test("opens a window with its size and title and answers its id", async () => {
		let native = stubNative({ "windows.open": { value: 2 } });
		STUB.native = native;
		let result = await windows.open("/about", { width: 400, height: 300, title: "About" });

		expect(isSuccess(result) && result.data).toBe(2);
		expect(native.calls).toEqual([
			{
				module: "windows",
				method: "open",
				args: { path: "/about", width: 400, height: 300, title: "About" },
			},
		]);
	});

	test("lists the open windows and the current one", async () => {
		let info = { id: 1, title: "Notes", path: "/", focused: true, main: true };
		STUB.native = stubNative({
			"windows.list": { value: [info] },
			"windows.current": { value: 1 },
		});
		let listed = await windows.list();
		let current = await windows.current();

		expect(isSuccess(listed) && listed.data).toEqual([info]);
		expect(isSuccess(current) && current.data).toBe(1);
	});

	test("sends the id with each per-window call", async () => {
		let native = stubNative({
			"windows.focus": {},
			"windows.close": {},
			"windows.setTitle": {},
			"windows.setSize": {},
			"windows.toggleFullScreen": {},
		});
		STUB.native = native;
		await windows.focus(3);
		await windows.close(3);
		await windows.setTitle(3, null);
		await windows.setSize(3, { width: 500, height: 400 });
		await windows.toggleFullScreen(3);

		expect(native.calls.map(({ method, args }) => [method, args])).toEqual([
			["focus", { id: 3 }],
			["close", { id: 3 }],
			["setTitle", { id: 3, title: null }],
			["setSize", { id: 3, width: 500, height: 400 }],
			["toggleFullScreen", { id: 3 }],
		]);
	});

	test("opens a window with its own title bar and vibrancy", async () => {
		let native = stubNative({ "windows.open": { value: 4 } });
		STUB.native = native;
		await windows.open("/panel", { titleBar: "hiddenInset", vibrancy: "sidebar" });

		expect(native.calls[0]?.args).toEqual({
			path: "/panel",
			titleBar: "hiddenInset",
			vibrancy: "sidebar",
		});
	});

	test("opens a tab of the calling window or of a given one", async () => {
		let native = stubNative({ "windows.open": { value: 5 } });
		STUB.native = native;
		await windows.open("/notes/2", { tab: true });
		await windows.open("/notes/3", { tab: 1, title: "Three" });
		await windows.open("/notes/4", { tab: false });

		expect(native.calls.map((message) => message.args)).toEqual([
			{ path: "/notes/2", tab: true },
			{ path: "/notes/3", title: "Three", tabWith: 1 },
			{ path: "/notes/4" },
		]);
	});

	test("merges every window into tabs and lists a window's tab group", async () => {
		let native = stubNative({
			"windows.mergeAll": {},
			"windows.tabs": { value: [1, 3, 2] },
		});
		STUB.native = native;
		await windows.mergeAll();
		await windows.mergeAll(3);
		let group = await windows.tabs(3);

		expect(isSuccess(group) && group.data).toEqual([1, 3, 2]);
		expect(native.calls.map(({ method, args }) => [method, args])).toEqual([
			["mergeAll", {}],
			["mergeAll", { id: 3 }],
			["tabs", { id: 3 }],
		]);
	});

	test("maps a tab the config disallows to disallowed", async () => {
		STUB.native = stubNative({ "windows.open": { error: { code: "disallowed" } } });
		let result = await windows.open("/", { tab: true });

		expect(isFailure(result) && result.error.code).toBe("disallowed");
	});

	test("reads the bounds and sends geometry and state changes", async () => {
		let frame = { x: 10, y: 40, width: 800, height: 600 };
		let native = stubNative({
			"windows.bounds": { value: frame },
			"windows.setBounds": {},
			"windows.center": {},
			"windows.minimize": {},
			"windows.restore": {},
			"windows.setAlwaysOnTop": {},
		});
		STUB.native = native;
		let read = await windows.bounds(2);
		await windows.setBounds(2, { width: 900 });
		await windows.setPosition(2, { x: 0, y: 25 });
		await windows.center(2);
		await windows.minimize(2);
		await windows.restore(2);
		await windows.setAlwaysOnTop(2, true);

		expect(isSuccess(read) && read.data).toEqual(frame);
		expect(native.calls.map(({ method, args }) => [method, args])).toEqual([
			["bounds", { id: 2 }],
			["setBounds", { id: 2, width: 900 }],
			["setBounds", { id: 2, x: 0, y: 25 }],
			["center", { id: 2 }],
			["minimize", { id: 2 }],
			["restore", { id: 2 }],
			["setAlwaysOnTop", { id: 2, on: true }],
		]);
	});

	test("finds text in the page with its options", async () => {
		let native = stubNative({ "windows.find": { value: { matchFound: true } } });
		STUB.native = native;
		let result = await windows.find(1, "invoice", { backwards: true, caseSensitive: true });

		expect(isSuccess(result) && result.data).toEqual({ matchFound: true });
		expect(native.calls[0]?.args).toEqual({
			id: 1,
			text: "invoice",
			backwards: true,
			caseSensitive: true,
		});
	});

	test("prints and answers a PDF as base64", async () => {
		let native = stubNative({
			"windows.print": { value: false },
			"windows.printToPDF": { value: "JVBERi0=" },
		});
		STUB.native = native;
		let printed = await windows.print(1);
		let pdf = await windows.printToPDF(1, { landscape: true });

		expect(isSuccess(printed) && printed.data).toBe(false);
		expect(isSuccess(pdf) && pdf.data).toBe("JVBERi0=");
		expect(native.calls[1]?.args).toEqual({ id: 1, landscape: true });
	});

	test("answers busy while the window shows a sheet", async () => {
		STUB.native = stubNative({ "windows.print": { error: { code: "busy" } } });
		let result = await windows.print(1);

		expect(isFailure(result) && result.error.code).toBe("busy");
	});

	test("delivers window state events", async () => {
		let seen: DesktopEvents["window"][] = [];
		let stop = on("window", (detail) => seen.push(detail));
		sendEvent("window", { id: 1, state: "resize" });
		await Promise.resolve();
		stop();

		expect(seen).toEqual([{ id: 1, state: "resize" }]);
	});

	test("delivers files dropped on a marked element with their paths and context", async () => {
		let seen: DesktopEvents["drop"][] = [];
		let stop = on("drop", (detail) => seen.push(detail));
		let drop: DesktopEvents["drop"] = {
			window: 2,
			paths: ["/Users/me/a.md", "/Users/me/b.txt"],
			target: "notes",
			context: null,
			x: 120,
			y: 48,
		};
		sendEvent("drop", drop);
		await Promise.resolve();
		stop();

		expect(seen).toEqual([drop]);
	});

	test("marks unsaved changes and sets the proxy icon's file", async () => {
		let native = stubNative({ "windows.setDocumentEdited": {}, "windows.setRepresentedFile": {} });
		STUB.native = native;
		await windows.setDocumentEdited(2, true);
		await windows.setRepresentedFile(2, "/Users/me/Notes/today.md");
		await windows.setRepresentedFile(2, null);

		expect(native.calls.map(({ method, args }) => [method, args])).toEqual([
			["setDocumentEdited", { id: 2, edited: true }],
			["setRepresentedFile", { id: 2, path: "/Users/me/Notes/today.md" }],
			["setRepresentedFile", { id: 2, path: null }],
		]);
	});

	test("answers not-found for a closed window", async () => {
		STUB.native = stubNative({ "windows.focus": { error: { code: "not-found" } } });
		let result = await windows.focus(9);

		expect(isFailure(result) && result.error.code).toBe("not-found");
	});
});
