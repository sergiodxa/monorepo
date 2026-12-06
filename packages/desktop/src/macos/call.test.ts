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

describe("call with a signal", () => {
	test("fails with aborted without reaching Swift when the signal is already aborted", async () => {
		let native = stubNative({ "ocr.read": { value: "text" } });
		STUB.native = native;
		let result = await call("ocr", "read", {}, { signal: AbortSignal.abort() });

		expect(isFailure(result) && result.error.code).toBe("aborted");
		expect(native.calls).toEqual([]);
	});

	test("fails with aborted at once and sends cancel with the call's id", async () => {
		let native = stubNative({
			"ocr.read": () => new Promise(() => {}),
			"ocr.cancel": {},
		});
		STUB.native = native;
		let controller = new AbortController();
		let pending = call("ocr", "read", { path: "/a.png" }, { signal: controller.signal });
		controller.abort();
		let result = await pending;
		let callId = native.calls[0]?.args.callId;

		expect(isFailure(result) && result.error.code).toBe("aborted");
		expect(typeof callId).toBe("string");
		expect(native.calls).toEqual([
			{ module: "ocr", method: "read", args: { path: "/a.png", callId } },
			{ module: "ocr", method: "cancel", args: { callId } },
		]);
	});

	test("stops listening for the abort once Swift answers", async () => {
		let native = stubNative({ "ocr.read": { value: "text" }, "ocr.cancel": {} });
		STUB.native = native;
		let controller = new AbortController();
		let result = await call<string>("ocr", "read", {}, { signal: controller.signal });
		controller.abort();

		expect(isSuccess(result) && result.data).toBe("text");
		expect(native.calls.map((sent) => sent.method)).toEqual(["read"]);
	});

	test("cancels ongoing work when the signal aborts after the answer", async () => {
		let native = stubNative({ "shazam.listen": {}, "shazam.cancel": {} });
		STUB.native = native;
		let controller = new AbortController();
		await call("shazam", "listen", {}, { signal: controller.signal, ongoing: true });
		controller.abort();
		await Promise.resolve();

		expect(native.calls.map((sent) => sent.method)).toEqual(["listen", "cancel"]);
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
