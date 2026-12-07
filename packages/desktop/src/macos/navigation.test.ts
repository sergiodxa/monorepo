/**
 * Tests for the navigation wrappers: the message each sends, the window scope, and how
 * navigation events reach `on()` listeners by state.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isFailure, isSuccess } from "@sdxc/result";
import { afterEach, describe, expect, test } from "vitest";

import type { NativeStub } from "../test.js";

import { sendEvent, stubNative } from "../test.js";

import type { NavigationEvent } from "./navigation.js";

import * as navigation from "./navigation.js";
import * as windows from "./windows.js";

/** The stub each test installs, removed after it. */
const STUB: { native?: NativeStub } = {};

afterEach(() => STUB.native?.restore());

describe("navigation", () => {
	test("selects a tab, in the calling view's window or a given one", async () => {
		let native = stubNative({ "navigation.select": {} });
		STUB.native = native;
		await navigation.select("archive");
		await navigation.select("inbox", { window: windows.get("w2") });

		expect(native.calls.map((message) => message.args)).toEqual([
			{ tab: "archive" },
			{ window: "w2", tab: "inbox" },
		]);
	});

	test("answers the calling view's tab and every tab of the window", async () => {
		let info = {
			window: "w1",
			key: "inbox",
			path: "/inbox?page=2",
			title: "Inbox",
			canGoBack: true,
			canGoForward: false,
			loaded: true,
		};
		let native = stubNative({
			"navigation.tab": { value: info },
			"navigation.tabs": { value: [info] },
		});
		STUB.native = native;
		let tab = await navigation.tab();
		let tabs = await navigation.tabs();

		expect(isSuccess(tab) && tab.data).toEqual(info);
		expect(isSuccess(tabs) && tabs.data).toEqual([info]);
	});

	test("visits a path, sending only the overrides given", async () => {
		let native = stubNative({ "navigation.visit": {} });
		STUB.native = native;
		await navigation.visit("/notes/3");
		await navigation.visit("/archive/12", { tab: "archive", replace: true });
		await navigation.visit("/compose", { open: "sheet" });

		expect(native.calls.map((message) => message.args)).toEqual([
			{ path: "/notes/3" },
			{ path: "/archive/12", tab: "archive", replace: true },
			{ path: "/compose", open: "sheet" },
		]);
	});

	test("goes back and forward, answering whether there was history to move through", async () => {
		STUB.native = stubNative({
			"navigation.back": { value: true },
			"navigation.forward": { value: false },
		});
		let back = await navigation.back();
		let forward = await navigation.forward();

		expect(isSuccess(back) && back.data).toBe(true);
		expect(isSuccess(forward) && forward.data).toBe(false);
	});

	test("opens a sheet with its size and answers the value it dismisses with", async () => {
		let native = stubNative({ "navigation.sheet": { value: { saved: true } } });
		STUB.native = native;
		let result = await navigation.sheet<{ saved: boolean }>("/notes/3/edit", {
			width: 500,
			height: 400,
		});

		expect(isSuccess(result) && result.data).toEqual({ saved: true });
		expect(native.calls[0]?.args).toEqual({ path: "/notes/3/edit", width: 500, height: 400 });
	});

	test("fails a sheet the person cancels", async () => {
		STUB.native = stubNative({
			"navigation.sheet": { error: { code: "cancelled", message: "The sheet was closed." } },
		});
		let result = await navigation.sheet("/compose");

		expect(isFailure(result) && result.error.code).toBe("cancelled");
	});

	test("closes the sheet with its signal and fails with aborted", async () => {
		let native = stubNative({
			"navigation.sheet": () => new Promise<never>(() => {}),
			"navigation.cancel": {},
		});
		STUB.native = native;
		let controller = new AbortController();
		let pending = navigation.sheet("/compose", { signal: controller.signal });
		controller.abort();
		let result = await pending;

		expect(isFailure(result) && result.error.code).toBe("aborted");
		expect(native.calls.map((message) => `${message.module}.${message.method}`)).toEqual([
			"navigation.sheet",
			"navigation.cancel",
		]);
	});

	test("dismisses with a value, or with none", async () => {
		let native = stubNative({ "navigation.dismiss": {} });
		STUB.native = native;
		await navigation.dismiss({ saved: true });
		await navigation.dismiss();

		expect(native.calls.map((message) => message.args)).toEqual([{ value: { saved: true } }, {}]);
	});

	test("sends a badge as text, and null to clear it", async () => {
		let native = stubNative({ "navigation.setBadge": {} });
		STUB.native = native;
		await navigation.setBadge("inbox", 3);
		await navigation.setBadge("inbox", null);

		expect(native.calls.map((message) => message.args)).toEqual([
			{ tab: "inbox", value: "3" },
			{ tab: "inbox", value: null },
		]);
	});

	test("delivers navigation events of one state, once when asked", async () => {
		let visits: NavigationEvent[] = [];
		let selects: string[] = [];
		let stop = navigation.on("visit", (event) => visits.push(event));
		navigation.on("select", (event) => selects.push(String(event.tab)), { once: true });
		sendEvent("navigation", { state: "select", window: "w1", tab: "archive", path: "/archive" });
		sendEvent("navigation", { state: "visit", window: "w1", tab: "archive", path: "/archive/2" });
		sendEvent("navigation", { state: "select", window: "w1", tab: "inbox", path: "/inbox" });
		await new Promise((resolve) => setTimeout(resolve, 0));
		stop();
		sendEvent("navigation", { state: "visit", window: "w1", tab: null, path: "/compose" });
		await new Promise((resolve) => setTimeout(resolve, 0));

		expect(selects).toEqual(["archive"]);
		expect(visits).toEqual([{ state: "visit", window: "w1", tab: "archive", path: "/archive/2" }]);
	});
});
