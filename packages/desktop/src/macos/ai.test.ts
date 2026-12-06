/**
 * Tests for the ai wrappers: what each call sends, the reasons availability answers, and
 * that `stream` turns `ai` events into a readable stream, buffering events that arrive early.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isFailure, isSuccess } from "@sdxc/result";
import { afterEach, describe, expect, test } from "vitest";

import type { NativeStub } from "../test.js";

import { sendEvent, stubNative } from "../test.js";

import * as ai from "./ai.js";

/** The stub each test installs, removed after it. */
const STUB: { native?: NativeStub } = {};

afterEach(() => STUB.native?.restore());

describe("ai", () => {
	test("availability answers the reason the model is unavailable", async () => {
		STUB.native = stubNative({
			"ai.availability": { value: { available: false, reason: "apple-intelligence-not-enabled" } },
		});
		let result = await ai.availability();

		expect(isSuccess(result) && result.data).toEqual({
			available: false,
			reason: "apple-intelligence-not-enabled",
		});
	});

	test("generate sends the prompt with its options", async () => {
		let native = stubNative({ "ai.generate": { value: "A short summary." } });
		STUB.native = native;
		let result = await ai.generate("Summarize this", {
			instructions: "Be brief",
			temperature: 0.2,
			maximumTokens: 80,
		});

		expect(isSuccess(result) && result.data).toBe("A short summary.");
		expect(native.calls[0]?.args).toEqual({
			prompt: "Summarize this",
			instructions: "Be brief",
			temperature: 0.2,
			maximumTokens: 80,
		});
	});

	test("generate keeps unsupported on an older Mac", async () => {
		STUB.native = stubNative({ "ai.generate": { error: { code: "unsupported" } } });
		let result = await ai.generate("Hi");

		expect(isFailure(result) && result.error.code).toBe("unsupported");
	});

	test("generateObject sends the schema and answers the parsed value", async () => {
		let schema: ai.JSONSchema = {
			type: "object",
			properties: { title: { type: "string" }, tags: { type: "array", items: { type: "string" } } },
			required: ["title"],
		};
		let native = stubNative({
			"ai.generateObject": { value: { title: "Groceries", tags: ["home"] } },
		});
		STUB.native = native;
		let result = await ai.generateObject<{ title: string; tags: string[] }>(
			"Title this note",
			schema,
		);

		expect(isSuccess(result) && result.data.title).toBe("Groceries");
		expect(native.calls[0]?.args).toEqual({ prompt: "Title this note", schema });
	});

	test("sessions are created, continued and closed by id", async () => {
		let native = stubNative({
			"ai.createSession": { value: "s1" },
			"ai.generate": { value: "Sure." },
			"ai.closeSession": {},
		});
		STUB.native = native;
		let session = await ai.createSession({ instructions: "You help with notes." });
		let id = isSuccess(session) ? session.data : "";
		await ai.generate("And now?", { session: id });
		await ai.closeSession(id);

		expect(native.calls.map((message) => message.args)).toEqual([
			{ instructions: "You help with notes." },
			{ prompt: "And now?", session: "s1" },
			{ id: "s1" },
		]);
	});

	test("stream reads the deltas of its own id, including ones sent before the reply", async () => {
		STUB.native = stubNative({
			"ai.stream": () => {
				sendEvent("ai", { id: "x1", delta: "Hel", text: "Hel", done: false });
				return { value: "x1" };
			},
		});
		let result = await ai.stream("Say hello");
		if (!isSuccess(result)) throw new Error("stream did not start");
		sendEvent("ai", { id: "other", delta: "nope", text: "nope", done: false });
		sendEvent("ai", { id: "x1", delta: "lo", text: "Hello", done: false });
		sendEvent("ai", { id: "x1", text: "Hello", done: true });
		let text = await ai.readAll(result.data);

		expect(isSuccess(text) && text.data).toBe("Hello");
	});

	test("a failure mid-stream errors the stream with its code", async () => {
		STUB.native = stubNative({ "ai.stream": { value: "x2" } });
		let result = await ai.stream("Say something rude");
		if (!isSuccess(result)) throw new Error("stream did not start");
		sendEvent("ai", { id: "x2", text: "", done: true, error: { code: "refused", message: "No." } });
		let text = await ai.readAll(result.data);

		expect(isFailure(text) && text.error.code).toBe("refused");
	});

	test("cancelling the stream cancels the request", async () => {
		let native = stubNative({ "ai.stream": { value: "x3" }, "ai.cancel": {} });
		STUB.native = native;
		let result = await ai.stream("Write a long story");
		if (!isSuccess(result)) throw new Error("stream did not start");
		await result.data.cancel();

		expect(native.calls.at(-1)).toEqual({ module: "ai", method: "cancel", args: { id: "x3" } });
	});
});
