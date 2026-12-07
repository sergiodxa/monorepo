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
	appearance,
	focus,
	haptic,
	hide,
	info,
	openAtLogin,
	paths,
	quit,
	recentDocuments,
	relaunch,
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
			sandboxed: false,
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

	test("appearance.set sends the preference and answers the new appearance", async () => {
		let native = stubNative({
			"app.appearance": { value: { dark: false, preference: "system" } },
			"app.setAppearance": (args) => ({
				value: { dark: args.preference === "dark", preference: args.preference },
			}),
		});
		STUBS.push(native);
		let before = await appearance.get();
		let after = await appearance.set("dark");

		expect(isSuccess(before) && before.data).toEqual({ dark: false, preference: "system" });
		expect(isSuccess(after) && after.data).toEqual({ dark: true, preference: "dark" });
		expect(native.calls[1]?.args).toEqual({ preference: "dark" });
	});

	test("openAtLogin.set answers requires-approval as a status, not a failure", async () => {
		let native = stubNative({
			"app.openAtLogin": { value: { status: "not-registered" } },
			"app.setOpenAtLogin": { value: { status: "requires-approval" } },
			"app.openLoginItemsSettings": {},
		});
		STUBS.push(native);
		let current = await openAtLogin.get();
		let result = await openAtLogin.set(true);
		let opened = await openAtLogin.openSettings();

		expect(isSuccess(current) && current.data).toEqual({ status: "not-registered" });
		expect(isSuccess(result) && result.data).toEqual({ status: "requires-approval" });
		expect(isSuccess(opened)).toBe(true);
		expect(native.calls.map((message) => [message.method, message.args])).toEqual([
			["openAtLogin", {}],
			["setOpenAtLogin", { enabled: true }],
			["openLoginItemsSettings", {}],
		]);
	});

	test("openAtLogin.set fails when macOS refuses", async () => {
		STUBS.push(stubNative({ "app.setOpenAtLogin": { error: { code: "failed" } } }));
		let result = await openAtLogin.set(false);

		expect(isFailure(result) && result.error.code).toBe("failed");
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
		await recentDocuments.add("~/a.md");
		let listed = await recentDocuments.list();
		await recentDocuments.clear();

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
