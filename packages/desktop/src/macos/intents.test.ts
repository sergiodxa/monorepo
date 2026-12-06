/**
 * Tests for the `intents` wrapper: the replies it sends Swift, and that `handle()` runs only
 * its intent with the parameters, replies with the handler's text and fails on a throw.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isFailure } from "@sdxc/result";
import { afterEach, describe, expect, test, vi } from "vitest";

import type { NativeStub } from "../test.js";

import { sendEvent, stubNative } from "../test.js";

import { fail, handle, reply } from "./intents.js";

/** The stubs and listeners each test installs, removed after it. */
const CLEANUP: (NativeStub | { restore(): void })[] = [];

afterEach(() => {
	for (let item of CLEANUP.splice(0)) item.restore();
});

describe("intents", () => {
	test("reply and fail send the run's id with the text or the error", async () => {
		let native = stubNative({ "intents.reply": {} });
		CLEANUP.push(native);
		await reply("i-1", "Added");
		await reply("i-2");
		await fail("i-3", "Too long");

		expect(native.calls.map((message) => [message.module, message.args])).toEqual([
			["intents", { id: "i-1", text: "Added" }],
			["intents", { id: "i-2" }],
			["intents", { id: "i-3", error: "Too long" }],
		]);
	});

	test("reply answers not-found for a run that already timed out", async () => {
		CLEANUP.push(stubNative({ "intents.reply": { error: { code: "not-found" } } }));
		let result = await reply("i-1", "Late");

		expect(isFailure(result) && result.error.code).toBe("not-found");
	});

	test("handle hands its intent's parameters to the handler and replies with its text", async () => {
		let native = stubNative({ "intents.reply": {} });
		CLEANUP.push(native);
		let handler = vi.fn(
			async (parameters: Record<string, unknown>) => `Added ${String(parameters.text)}`,
		);
		CLEANUP.push({ restore: handle("add-note", handler) });
		sendEvent("intent", { id: "i-1", intent: "search", parameters: {} });
		sendEvent("intent", { id: "i-2", intent: "add-note", parameters: { text: "Milk" } });

		await vi.waitFor(() => expect(native.calls).toHaveLength(1));
		expect(handler).toHaveBeenCalledOnce();
		expect(native.calls[0]?.args).toEqual({ id: "i-2", text: "Added Milk" });
	});

	test("handle fails the run when the handler throws", async () => {
		let native = stubNative({ "intents.reply": {} });
		CLEANUP.push(native);
		CLEANUP.push({
			restore: handle("add-note", async () => {
				throw new Error("The note is empty");
			}),
		});
		sendEvent("intent", { id: "i-1", intent: "add-note", parameters: { text: "" } });

		await vi.waitFor(() => expect(native.calls).toHaveLength(1));
		expect(native.calls[0]?.args).toEqual({ id: "i-1", error: "The note is empty" });
	});
});
