/**
 * Tests for the shell wrappers: the message each sends and how replies map.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isFailure, isSuccess } from "@sdxc/result";
import { afterEach, describe, expect, test } from "vitest";

import type { NativeStub } from "../test.js";

import { stubNative } from "../test.js";

import * as shell from "./shell.js";

/** The stub each test installs, removed after it. */
const STUB: { native?: NativeStub } = {};

afterEach(() => STUB.native?.restore());

describe("shell", () => {
	test("sends a URL object as its string", async () => {
		let native = stubNative({ "shell.openExternal": {} });
		STUB.native = native;
		await shell.openExternal(new URL("https://sdxc.dev"));

		expect(native.calls[0]?.args).toEqual({ url: "https://sdxc.dev/" });
	});

	test("sends paths to open, reveal and trash, answering the trashed path", async () => {
		let native = stubNative({
			"shell.openPath": {},
			"shell.showInFinder": {},
			"shell.trash": { value: "/Users/me/.Trash/a.txt" },
			"shell.beep": {},
		});
		STUB.native = native;
		await shell.openPath("~/a.txt");
		await shell.showInFinder(["~/a.txt", "~/b.txt"]);
		await shell.showInFinder("~/a.txt");
		let trashed = await shell.trash("~/a.txt");
		await shell.beep();

		expect(native.calls.map((message) => [message.method, message.args])).toEqual([
			["openPath", { path: "~/a.txt" }],
			["showInFinder", { paths: ["~/a.txt", "~/b.txt"] }],
			["showInFinder", { paths: ["~/a.txt"] }],
			["trash", { path: "~/a.txt" }],
			["beep", {}],
		]);
		expect(isSuccess(trashed) && trashed.data).toBe("/Users/me/.Trash/a.txt");
	});

	test("sends allowApps so the host opens an app only when asked", async () => {
		let native = stubNative({ "shell.openPath": {} });
		STUB.native = native;
		await shell.openPath("/Applications/Notes.app", { allowApps: true });

		expect(native.calls[0]?.args).toEqual({ path: "/Applications/Notes.app", allowApps: true });
	});

	test("sends the chosen app and background to both open calls", async () => {
		let native = stubNative({ "shell.openPath": {}, "shell.openExternal": {} });
		STUB.native = native;
		await shell.openPath("~/a.md", { app: "com.apple.TextEdit", background: true });
		await shell.openExternal("https://sdxc.dev", { app: "com.apple.Safari" });

		expect(native.calls.map((message) => message.args)).toEqual([
			{ path: "~/a.md", app: "com.apple.TextEdit", background: true },
			{ url: "https://sdxc.dev", app: "com.apple.Safari" },
		]);
	});

	test("appFor sends URLs and schemed strings as url and other strings as path", async () => {
		let safari = {
			name: "Safari",
			identifier: "com.apple.Safari",
			path: "/Applications/Safari.app",
		};
		let native = stubNative({ "shell.appFor": { value: safari } });
		STUB.native = native;
		let result = await shell.appFor(new URL("https://sdxc.dev"));
		await shell.appFor("mailto:me@sdxc.dev");
		await shell.appFor("~/a.md");
		await shell.appFor("/Users/me/a.md");

		expect(native.calls.map((message) => message.args)).toEqual([
			{ url: "https://sdxc.dev/" },
			{ url: "mailto:me@sdxc.dev" },
			{ path: "~/a.md" },
			{ path: "/Users/me/a.md" },
		]);
		expect(isSuccess(result) && result.data).toEqual(safari);
	});

	test("appFor answers null when no app opens the target", async () => {
		STUB.native = stubNative({ "shell.appFor": { value: null } });
		let result = await shell.appFor("nothing-handles-this://x");

		expect(isSuccess(result) && result.data).toBeNull();
	});

	test("answers an app opened without allowApps as denied", async () => {
		STUB.native = stubNative({ "shell.openPath": { error: { code: "denied" } } });
		let result = await shell.openPath("~/Downloads/install.command");

		expect(isFailure(result) && result.error.code).toBe("denied");
	});

	test("answers a URL scheme no app handles as not-found", async () => {
		STUB.native = stubNative({ "shell.openExternal": { error: { code: "not-found" } } });
		let result = await shell.openExternal("nothing-handles-this://x");

		expect(isFailure(result) && result.error.code).toBe("not-found");
	});

	test("answers a refused file URL as invalid", async () => {
		STUB.native = stubNative({ "shell.openExternal": { error: { code: "invalid" } } });
		let result = await shell.openExternal("file:///etc/hosts");

		expect(isFailure(result) && result.error.code).toBe("invalid");
	});

	test("share sends the content with a URL object as its string and answers the service", async () => {
		let native = stubNative({ "shell.share": { value: { service: "Messages" } } });
		STUB.native = native;
		let result = await shell.share(
			{ text: "Look", url: new URL("https://sdxc.dev"), paths: ["~/a.txt"] },
			{ x: 12, y: 40 },
		);

		expect(native.calls[0]?.args).toEqual({
			content: { text: "Look", url: "https://sdxc.dev/", paths: ["~/a.txt"] },
			anchor: { x: 12, y: 40 },
		});
		expect(isSuccess(result) && result.data).toEqual({ service: "Messages" });
	});

	test("share answers a dismissed picker as a null service", async () => {
		let native = stubNative({ "shell.share": { value: { service: null } } });
		STUB.native = native;
		let result = await shell.share({ text: "Look" });

		expect(native.calls[0]?.args).toEqual({ content: { text: "Look" }, anchor: {} });
		expect(isSuccess(result) && result.data.service).toBeNull();
	});
});
