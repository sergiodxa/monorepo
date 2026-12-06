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
	test("available fails with the reason the model cannot answer", async () => {
		STUB.native = stubNative({ "ai.available": { error: { code: "not-ready" } } });
		let result = await ai.available();

		expect(isFailure(result) && result.error.code).toBe("not-ready");
	});

	test("generate with an already aborted signal never reaches Swift", async () => {
		let native = stubNative({ "ai.generate": { value: "Too late." } });
		STUB.native = native;
		let result = await ai.generate("Hi", { signal: AbortSignal.abort() });

		expect(isFailure(result) && result.error.code).toBe("aborted");
		expect(native.calls).toEqual([]);
	});

	test("aborting generate cancels the request by its call id", async () => {
		let native = stubNative({
			"ai.generate": () => new Promise(() => {}),
			"ai.cancel": {},
		});
		STUB.native = native;
		let controller = new AbortController();
		let pending = ai.generate("Write a long story", { signal: controller.signal });
		controller.abort();
		let result = await pending;
		let callId = native.calls[0]?.args.callId;

		expect(isFailure(result) && result.error.code).toBe("aborted");
		expect(native.calls[0]?.args).not.toHaveProperty("signal");
		expect(native.calls.at(-1)).toEqual({ module: "ai", method: "cancel", args: { callId } });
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
		let id = "";
		STUB.native = stubNative({
			"ai.stream": (args) => {
				id = String(args.callId);
				sendEvent("ai", { id, delta: "Hel", text: "Hel", done: false });
				return { value: id };
			},
		});
		let result = await ai.stream("Say hello");
		if (!isSuccess(result)) throw new Error("stream did not start");
		sendEvent("ai", { id: "other", delta: "nope", text: "nope", done: false });
		sendEvent("ai", { id, delta: "lo", text: "Hello", done: false });
		sendEvent("ai", { id, text: "Hello", done: true });
		let text = await ai.readAll(result.data);

		expect(isSuccess(text) && text.data).toBe("Hello");
	});

	test("a failure mid-stream errors the stream with its code", async () => {
		STUB.native = stubNative({ "ai.stream": (args) => ({ value: args.callId }) });
		let result = await ai.stream("Say something rude");
		if (!isSuccess(result)) throw new Error("stream did not start");
		let id = String(STUB.native.calls[0]?.args.callId);
		sendEvent("ai", { id, text: "", done: true, error: { code: "refused", message: "No." } });
		let text = await ai.readAll(result.data);

		expect(isFailure(text) && text.error.code).toBe("refused");
	});

	test("cancelling the stream sends cancel with its call id", async () => {
		let native = stubNative({ "ai.stream": (args) => ({ value: args.callId }), "ai.cancel": {} });
		STUB.native = native;
		let result = await ai.stream("Write a long story");
		if (!isSuccess(result)) throw new Error("stream did not start");
		await result.data.cancel();
		let callId = native.calls[0]?.args.callId;

		expect(native.calls.at(-1)).toEqual({ module: "ai", method: "cancel", args: { callId } });
	});

	test("aborting the signal ends the stream and cancels the request", async () => {
		let native = stubNative({ "ai.stream": (args) => ({ value: args.callId }), "ai.cancel": {} });
		STUB.native = native;
		let controller = new AbortController();
		let result = await ai.stream("Write a long story", { signal: controller.signal });
		if (!isSuccess(result)) throw new Error("stream did not start");
		let callId = String(native.calls[0]?.args.callId);
		let reader = result.data.getReader();
		sendEvent("ai", { id: callId, delta: "Once", text: "Once", done: false });
		let first = await reader.read();
		controller.abort();
		sendEvent("ai", { id: callId, delta: " upon", text: "Once upon", done: false });
		let rest = await reader.read();

		expect(first).toEqual({ done: false, value: "Once" });
		expect(rest).toEqual({ done: true, value: undefined });
		expect(native.calls.at(-1)).toEqual({ module: "ai", method: "cancel", args: { callId } });
	});

	test("stream with an already aborted signal never reaches Swift", async () => {
		let native = stubNative({ "ai.stream": (args) => ({ value: args.callId }) });
		STUB.native = native;
		let result = await ai.stream("Hi", { signal: AbortSignal.abort() });

		expect(isFailure(result) && result.error.code).toBe("aborted");
		expect(native.calls).toEqual([]);
	});
});
