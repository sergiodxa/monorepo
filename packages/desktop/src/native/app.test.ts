/**
 * Tests for the `app` wrapper: the message each function sends Swift and how its
 * reply maps to the result.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isFailure, isSuccess } from "@sdxc/result";
import { afterEach, describe, expect, test } from "vitest";

import type { NativeStub } from "../test.js";

import { stubNative } from "../test.js";

import {
	addRecentDocument,
	appearance,
	clearRecentDocuments,
	focus,
	haptic,
	hide,
	info,
	loginItem,
	paths,
	quit,
	recentDocuments,
	relaunch,
	setAppearance,
	setLoginItem,
} from "./app.js";

/** The stubs each test installs, removed after it. */
const STUBS: NativeStub[] = [];

afterEach(() => {
	for (let stub of STUBS.splice(0)) stub.restore();
});

describe("app", () => {
	test("info answers the bundle's details", async () => {
		let details = {
			name: "Notes",
			identifier: "com.sdxc.macos",
			version: "1.0",
			build: "1",
			path: "/Applications/Notes.app",
			executable: "/Applications/Notes.app/Contents/MacOS/Notes",
			architecture: "arm64",
			systemVersion: "27.0.0",
		};
		STUBS.push(stubNative({ "app.info": { value: details } }));
		let result = await info();

		expect(isSuccess(result) && result.data).toEqual(details);
	});

	test("quit, relaunch, hide and focus send no arguments", async () => {
		let native = stubNative({
			"app.quit": {},
			"app.relaunch": {},
			"app.hide": {},
			"app.focus": {},
		});
		STUBS.push(native);
		await quit();
		await relaunch();
		await hide();
		await focus();

		expect(native.calls.map((message) => [message.method, message.args])).toEqual([
			["quit", {}],
			["relaunch", {}],
			["hide", {}],
			["focus", {}],
		]);
	});

	test("setAppearance sends the setting and answers the new appearance", async () => {
		let native = stubNative({
			"app.appearance": { value: { dark: false, setting: "system" } },
			"app.setAppearance": (args) => ({
				value: { dark: args.setting === "dark", setting: args.setting },
			}),
		});
		STUBS.push(native);
		let before = await appearance();
		let after = await setAppearance("dark");

		expect(isSuccess(before) && before.data).toEqual({ dark: false, setting: "system" });
		expect(isSuccess(after) && after.data).toEqual({ dark: true, setting: "dark" });
		expect(native.calls[1]?.args).toEqual({ setting: "dark" });
	});

	test("setLoginItem sends enabled and answers requires-approval as a failure", async () => {
		let native = stubNative({
			"app.loginItem": { value: { enabled: false, status: "not-registered" } },
			"app.setLoginItem": { error: { code: "requires-approval" } },
		});
		STUBS.push(native);
		let current = await loginItem();
		let result = await setLoginItem(true);

		expect(isSuccess(current) && current.data.status).toBe("not-registered");
		expect(isFailure(result) && result.error.code).toBe("requires-approval");
		expect(native.calls[1]?.args).toEqual({ enabled: true });
	});

	test("paths answers the app's folders", async () => {
		STUBS.push(
			stubNative({
				"app.paths": { value: { data: "/Users/me/Library/Application Support/com.sdxc.macos" } },
			}),
		);
		let result = await paths();

		expect(isSuccess(result) && result.data.data).toContain("com.sdxc.macos");
	});

	test("recent documents are added, listed and cleared", async () => {
		let native = stubNative({
			"app.addRecentDocument": {},
			"app.recentDocuments": { value: ["/Users/me/a.md"] },
			"app.clearRecentDocuments": {},
		});
		STUBS.push(native);
		await addRecentDocument("~/a.md");
		let listed = await recentDocuments();
		await clearRecentDocuments();

		expect(isSuccess(listed) && listed.data).toEqual(["/Users/me/a.md"]);
		expect(native.calls.map((message) => [message.method, message.args])).toEqual([
			["addRecentDocument", { path: "~/a.md" }],
			["recentDocuments", {}],
			["clearRecentDocuments", {}],
		]);
	});

	test("haptic sends the pattern, generic by default", async () => {
		let native = stubNative({ "app.haptic": {} });
		STUBS.push(native);
		await haptic();
		await haptic("alignment");

		expect(native.calls.map((message) => message.args)).toEqual([
			{ pattern: "generic" },
			{ pattern: "alignment" },
		]);
	});
});
