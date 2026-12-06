/**
 * Tests for the `services` wrapper: the replies it sends Swift, and that `handle()` runs
 * only its service, replies with the handler's text and fails a run whose handler throws.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isSuccess } from "@sdxc/result";
import { afterEach, describe, expect, test, vi } from "vitest";

import type { NativeStub } from "../test.js";

import { sendEvent, stubNative } from "../test.js";

import { fail, handle, reply } from "./services.js";

/** The stubs and listeners each test installs, removed after it. */
const CLEANUP: (NativeStub | { restore(): void })[] = [];

afterEach(() => {
	for (let item of CLEANUP.splice(0)) item.restore();
});

describe("services", () => {
	test("reply and fail send the run's id with the text or the error", async () => {
		let native = stubNative({ "services.reply": {} });
		CLEANUP.push(native);
		let replied = await reply("s-1", "HELLO");
		await reply("s-2");
		await fail("s-3", "Nothing selected");

		expect(isSuccess(replied)).toBe(true);
		expect(native.calls.map((message) => message.args)).toEqual([
			{ id: "s-1", text: "HELLO" },
			{ id: "s-2" },
			{ id: "s-3", error: "Nothing selected" },
		]);
	});

	test("handle replies with the handler's text for its own service only", async () => {
		let native = stubNative({ "services.reply": {} });
		CLEANUP.push(native);
		let handler = vi.fn((request: { text?: string }) => request.text?.toUpperCase());
		CLEANUP.push({ restore: handle("shout", handler) });
		sendEvent("service", { id: "s-1", service: "other", returns: true, text: "a" });
		sendEvent("service", { id: "s-2", service: "shout", returns: true, text: "hi" });

		await vi.waitFor(() => expect(native.calls).toHaveLength(1));
		expect(handler).toHaveBeenCalledOnce();
		expect(native.calls[0]?.args).toEqual({ id: "s-2", text: "HI" });
	});

	test("handle fails a run whose handler throws, and sends nothing for a service without return types", async () => {
		let native = stubNative({ "services.reply": {} });
		CLEANUP.push(native);
		CLEANUP.push({
			restore: handle("broken", () => {
				throw new Error("No notes folder");
			}),
		});
		let saved = vi.fn();
		CLEANUP.push({ restore: handle("save", saved) });
		sendEvent("service", { id: "s-1", service: "save", returns: false, text: "x" });
		sendEvent("service", { id: "s-2", service: "broken", returns: true, text: "x" });

		await vi.waitFor(() => expect(native.calls).toHaveLength(1));
		expect(saved).toHaveBeenCalledOnce();
		expect(native.calls[0]?.args).toEqual({ id: "s-2", error: "No notes folder" });
	});
});
