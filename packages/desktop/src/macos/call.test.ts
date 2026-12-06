/**
 * Tests for the native call channel and events, with WebKit's message handler stubbed
 * the way an app's own tests stub it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isFailure, isSuccess } from "@sdxc/result";
import { afterEach, describe, expect, test } from "vitest";

import type { NativeStub } from "../test.js";

import { sendEvent, stubNative } from "../test.js";

import { call } from "./call.js";
import { on } from "./events.js";

/** The stub each test installs, removed after it. */
const STUB: { native?: NativeStub } = {};

afterEach(() => STUB.native?.restore());

describe("call", () => {
	test("fails with unavailable outside the app", async () => {
		let result = await call("clipboard", "readText");

		expect(isFailure(result) && result.error.code).toBe("unavailable");
	});

	test("sends the module, method and arguments and answers the value", async () => {
		let native = stubNative({ "clipboard.readText": { value: "hello" } });
		STUB.native = native;
		let result = await call<string>("clipboard", "readText", { type: "plain" });

		expect(isSuccess(result) && result.data).toBe("hello");
		expect(native.calls).toEqual([
			{ module: "clipboard", method: "readText", args: { type: "plain" } },
		]);
	});

	test("answers Swift's error code and message as a NativeError", async () => {
		STUB.native = stubNative({
			"keychain.get": { error: { code: "not-found", message: "No item" } },
		});
		let result = await call("keychain", "get");

		expect(isFailure(result) && [result.error.code, result.error.message]).toEqual([
			"not-found",
			"No item",
		]);
	});
});

describe("on", () => {
	test("calls the listener with each event of its type until stopped", async () => {
		let seen: string[] = [];
		let stop = on("command", (detail) => seen.push(detail.command));
		sendEvent("command", { command: "new-note", source: "menu" });
		sendEvent("setting", { key: "theme", value: "dark" });
		await Promise.resolve();
		stop();
		sendEvent("command", { command: "ignored", source: "menu" });
		await Promise.resolve();

		expect(seen).toEqual(["new-note"]);
	});

	test("stops the listener when its signal aborts", async () => {
		let seen: string[] = [];
		let controller = new AbortController();
		on("open-url", ({ url }) => seen.push(url), { signal: controller.signal });
		sendEvent("open-url", { url: "app://one" });
		await Promise.resolve();
		controller.abort();
		sendEvent("open-url", { url: "app://two" });
		await Promise.resolve();

		expect(seen).toEqual(["app://one"]);
	});

	test("subscribes nothing with an already aborted signal", async () => {
		let seen: string[] = [];
		on("open-url", ({ url }) => seen.push(url), { signal: AbortSignal.abort() });
		sendEvent("open-url", { url: "app://one" });
		await Promise.resolve();

		expect(seen).toEqual([]);
	});

	test("receives only the first event with once, even two sent together", async () => {
		let seen: string[] = [];
		on("open-file", ({ path }) => seen.push(path), { once: true });
		sendEvent("open-file", { path: "/a" });
		sendEvent("open-file", { path: "/b" });
		await Promise.resolve();

		expect(seen).toEqual(["/a"]);
	});

	test("skips a listener stopped after an event was sent but before it ran", async () => {
		let seen: string[] = [];
		let stop = on("open-file", ({ path }) => seen.push(path));
		sendEvent("open-file", { path: "/a" });
		stop();
		await Promise.resolve();

		expect(seen).toEqual([]);
	});
});
