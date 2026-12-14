/**
 * Tests for the windows wrappers: the message each sends and how replies map to handles.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isFailure, isSuccess } from "@sdxc/result";
import { afterEach, describe, expect, expectTypeOf, test } from "vitest";

import type { NativeStub } from "../test.js";

import { sendEvent, stubNative } from "../test.js";

import type { DesktopEvents } from "./events.js";
import type { Rect } from "./screen.js";

import { on } from "./events.js";
import * as windows from "./windows.js";

/** The stub each test installs, removed after it. */
const STUB: { native?: NativeStub } = {};

afterEach(() => STUB.native?.restore());

describe("windows", () => {
	test("opens a window with its size and title and answers a handle with its id", async () => {
		let native = stubNative({ "windows.open": { value: "a1" } });
		STUB.native = native;
		let result = await windows.open("/about", { width: 400, height: 300, title: "About" });

		expect(isSuccess(result) && result.data.id).toBe("a1");
		expect(isSuccess(result) && result.data).toBeInstanceOf(windows.AppWindow);
		expect(native.calls).toEqual([
			{
				module: "windows",
				method: "open",
				args: { path: "/about", width: 400, height: 300, title: "About" },
			},
		]);
	});

	test("opens a window with its own title bar and vibrancy, behind the active app", async () => {
		let native = stubNative({ "windows.open": { value: "a4" } });
		STUB.native = native;
		await windows.open("/panel", { titleBar: "hiddenInset", vibrancy: "sidebar", activate: false });

		expect(native.calls[0]?.args).toEqual({
			path: "/panel",
			titleBar: "hiddenInset",
			vibrancy: "sidebar",
			activate: false,
		});
	});

	test("opens a tab of the calling window or of a given one", async () => {
		let native = stubNative({ "windows.open": { value: "a5" } });
		STUB.native = native;
		await windows.open("/notes/2", { tab: true });
		await windows.open("/notes/3", { tab: windows.get("a1"), title: "Three" });
		await windows.open("/notes/4", { tab: false });

		expect(native.calls.map((message) => message.args)).toEqual([
			{ path: "/notes/2", tab: true },
			{ path: "/notes/3", title: "Three", tabWith: "a1" },
			{ path: "/notes/4" },
		]);
	});

	test("lists the open windows and the current one as handles", async () => {
		STUB.native = stubNative({
			"windows.list": { value: ["a1", "a2"] },
			"windows.current": { value: "a2" },
		});
		let listed = await windows.list();
		let current = await windows.current();

		expect(isSuccess(listed) && listed.data.map((win) => win.id)).toEqual(["a1", "a2"]);
		expect(isSuccess(current) && current.data?.id).toBe("a2");
	});

	test("answers null for the current window when none is open", async () => {
		STUB.native = stubNative({ "windows.current": { value: null } });
		let current = await windows.current();

		expect(isSuccess(current) && current.data).toBeNull();
	});

	test("gets a handle from a stored id without calling the host", async () => {
		let native = stubNative({});
		STUB.native = native;
		let win = windows.get("a3");

		expect(win.id).toBe("a3");
		expect(native.calls).toEqual([]);
	});

	test("reads a window's state", async () => {
		let info: windows.WindowInfo = {
			title: "Notes",
			path: "/",
			focused: true,
			main: true,
			minimized: false,
			fullScreen: false,
			alwaysOnTop: false,
			edited: true,
			file: null,
		};
		let native = stubNative({ "windows.info": { value: info } });
		STUB.native = native;
		let result = await windows.get("a1").info();

		expect(isSuccess(result) && result.data).toEqual(info);
		expect(native.calls[0]?.args).toEqual({ id: "a1" });
	});

	test("sends the id with each call a handle makes", async () => {
		let native = stubNative({
			"windows.navigate": {},
			"windows.reload": {},
			"windows.focus": {},
			"windows.close": {},
			"windows.setTitle": {},
			"windows.setFullScreen": {},
			"windows.setMinimized": {},
			"windows.setAlwaysOnTop": {},
			"windows.setEdited": {},
			"windows.setFile": {},
			"windows.center": {},
			"windows.mergeAllWindows": {},
		});
		STUB.native = native;
		let win = windows.get("a3");
		await win.navigate("/notes/7");
		await win.reload();
		await win.focus();
		await win.close();
		await win.setTitle(null);
		await win.setFullScreen(true);
		await win.setMinimized(false);
		await win.setAlwaysOnTop(true);
		await win.setEdited(true);
		await win.setFile("/Users/me/Notes/today.md");
		await win.setFile(null);
		await win.center();
		await win.mergeAllWindows();

		expect(native.calls.map(({ method, args }) => [method, args])).toEqual([
			["navigate", { id: "a3", path: "/notes/7" }],
			["reload", { id: "a3" }],
			["focus", { id: "a3" }],
			["close", { id: "a3" }],
			["setTitle", { id: "a3", title: null }],
			["setFullScreen", { id: "a3", on: true }],
			["setMinimized", { id: "a3", on: false }],
			["setAlwaysOnTop", { id: "a3", on: true }],
			["setEdited", { id: "a3", on: true }],
			["setFile", { id: "a3", path: "/Users/me/Notes/today.md" }],
			["setFile", { id: "a3", path: null }],
			["center", { id: "a3" }],
			["mergeAllWindows", { id: "a3" }],
		]);
	});

	test("reads and changes the bounds", async () => {
		let frame = { x: 10, y: 40, width: 800, height: 600 };
		let native = stubNative({ "windows.bounds": { value: frame }, "windows.setBounds": {} });
		STUB.native = native;
		let win = windows.get("a2");
		let read = await win.bounds();
		await win.setBounds({ x: 0, y: 25, width: 900 });

		expect(isSuccess(read) && read.data).toEqual(frame);
		expect(native.calls[1]?.args).toEqual({ id: "a2", x: 0, y: 25, width: 900 });
		expectTypeOf<Parameters<typeof win.setBounds>[0]>().toEqualTypeOf<Partial<Rect>>();
	});

	test("lists a window's tab group as handles", async () => {
		STUB.native = stubNative({ "windows.tabs": { value: ["a1", "a3", "a2"] } });
		let group = await windows.get("a3").tabs();

		expect(isSuccess(group) && group.data.map((win) => win.id)).toEqual(["a1", "a3", "a2"]);
	});

	test("maps a tab the config disallows to unavailable", async () => {
		STUB.native = stubNative({ "windows.open": { error: { code: "unavailable" } } });
		let result = await windows.open("/", { tab: true });

		expect(isFailure(result) && result.error.code).toBe("unavailable");
	});

	test("finds text in the page and answers whether it matched", async () => {
		let native = stubNative({ "windows.find": { value: true } });
		STUB.native = native;
		let result = await windows.get("a1").find("invoice", { backwards: true, caseSensitive: true });

		expect(isSuccess(result) && result.data).toBe(true);
		expect(native.calls[0]?.args).toEqual({
			id: "a1",
			text: "invoice",
			backwards: true,
			caseSensitive: true,
		});
	});

	test("prints and answers a PDF as bytes", async () => {
		let native = stubNative({
			"windows.print": { value: false },
			"windows.printToPDF": { value: "JVBERi0=" },
		});
		STUB.native = native;
		let win = windows.get("a1");
		let printed = await win.print();
		let pdf = await win.printToPDF({ landscape: true });

		expect(isSuccess(printed) && printed.data).toBe(false);
		expect(isSuccess(pdf) && [...pdf.data]).toEqual([0x25, 0x50, 0x44, 0x46, 0x2d]);
		expect(native.calls[1]?.args).toEqual({ id: "a1", landscape: true });
	});

	test("answers busy while the window shows a sheet", async () => {
		STUB.native = stubNative({ "windows.print": { error: { code: "busy" } } });
		let result = await windows.get("a1").print();

		expect(isFailure(result) && result.error.code).toBe("busy");
	});

	test("answers not-found for a closed window", async () => {
		STUB.native = stubNative({ "windows.focus": { error: { code: "not-found" } } });
		let result = await windows.get("gone").focus();

		expect(isFailure(result) && result.error.code).toBe("not-found");
	});

	test("delivers only its own window's state to a handle's listener", async () => {
		let seen: string[] = [];
		let win = windows.get("w1");
		let stop = win.on("resize", () => seen.push("resize"));
		let closed = win.on("close", () => seen.push("close"), { once: true });
		sendEvent("window", { id: "w2", state: "resize" });
		sendEvent("window", { id: "w1", state: "focus" });
		sendEvent("window", { id: "w1", state: "resize" });
		sendEvent("window", { id: "w1", state: "close" });
		sendEvent("window", { id: "w1", state: "close" });
		await Promise.resolve();
		stop();
		closed();

		expect(seen).toEqual(["resize", "close"]);
	});

	test("stops a handle's listener when its signal aborts", async () => {
		let seen: string[] = [];
		let controller = new AbortController();
		windows.get("w1").on("move", () => seen.push("move"), { signal: controller.signal });
		controller.abort();
		sendEvent("window", { id: "w1", state: "move" });
		await Promise.resolve();

		expect(seen).toEqual([]);
	});

	test("delivers files dropped on a marked element with their paths and context", async () => {
		let seen: DesktopEvents["drop"][] = [];
		let stop = on("drop", (detail) => seen.push(detail));
		let drop: DesktopEvents["drop"] = {
			window: "w2",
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
});

test("printToPDF() answers PDF bytes Response and Blob accept", () => {
	type Print = Awaited<ReturnType<windows.AppWindow["printToPDF"]>>;
	type Pdf = Extract<Print, { status: "success" }>["data"];
	expectTypeOf<Pdf>().toEqualTypeOf<Uint8Array<ArrayBuffer>>();
	expectTypeOf<Pdf>().toExtend<BodyInit>();
	expectTypeOf<Pdf>().toExtend<BlobPart>();
});
