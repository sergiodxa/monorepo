/**
 * Tests for the speech wrappers: the options `say` sends, how a signal cancels a reading or a
 * transcription, the voices answered, and the transcripts a `listen` iterable yields.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isFailure, isSuccess } from "@sdxc/result";
import { afterEach, describe, expect, test, vi } from "vitest";

import type { NativeStub } from "../test.js";

import { sendEvent, stubNative } from "../test.js";

import { on } from "./events.js";
import * as speech from "./speech.js";

/** The stub each test installs, removed after it. */
const STUB: { native?: NativeStub } = {};

afterEach(() => {
	STUB.native?.restore();
	vi.restoreAllMocks();
});

describe("speech.say", () => {
	test("sends the text with its options", async () => {
		let native = stubNative({ "speech.say": {} });
		STUB.native = native;
		let result = await speech.say("Hello", { voice: "com.apple.voice.Samantha", rate: 1.2 });

		expect(isSuccess(result)).toBe(true);
		expect(native.calls[0]?.args).toEqual({
			text: "Hello",
			voice: "com.apple.voice.Samantha",
			rate: 1.2,
		});
	});

	test("maps a missing voice to not-found", async () => {
		STUB.native = stubNative({ "speech.say": { error: { code: "not-found" } } });
		let result = await speech.say("Hello", { voice: "missing" });

		expect(isFailure(result) && result.error.code).toBe("not-found");
	});

	test("aborting sends cancel with the call's callId and fails with aborted", async () => {
		let controller = new AbortController();
		let native = stubNative({
			"speech.say": () => new Promise(() => {}),
			"speech.cancel": {},
		});
		STUB.native = native;
		let reading = speech.say("A long note", { signal: controller.signal });
		await Promise.resolve();
		controller.abort();
		let result = await reading;

		expect(isFailure(result) && result.error.code).toBe("aborted");
		expect(native.calls.map((message) => message.method)).toEqual(["say", "cancel"]);
		expect(native.calls[0]?.args.callId).toEqual(expect.any(String));
		expect(native.calls[1]?.args).toEqual({ callId: native.calls[0]?.args.callId });
	});

	test("an aborted signal fails without reaching Swift", async () => {
		let native = stubNative({ "speech.say": {} });
		STUB.native = native;
		let result = await speech.say("Hello", { signal: AbortSignal.abort() });

		expect(isFailure(result) && result.error.code).toBe("aborted");
		expect(native.calls).toEqual([]);
	});
});

describe("speech", () => {
	test("pause, resume, speaking and voices call their methods", async () => {
		let voice: speech.Voice = {
			id: "com.apple.voice.Samantha",
			name: "Samantha",
			language: "en-US",
			quality: "enhanced",
			default: true,
		};
		let native = stubNative({
			"speech.pause": {},
			"speech.resume": {},
			"speech.speaking": { value: true },
			"speech.voices": { value: [voice] },
		});
		STUB.native = native;
		await speech.pause();
		await speech.resume();
		let speaking = await speech.speaking();
		let voices = await speech.voices();

		expect(native.calls.map((message) => message.method)).toEqual([
			"pause",
			"resume",
			"speaking",
			"voices",
		]);
		expect(isSuccess(speaking) && speaking.data).toBe(true);
		expect(isSuccess(voices) && voices.data).toEqual([voice]);
	});

	test("speech events reach on() listeners", async () => {
		let seen: speech.SpeechEvent[] = [];
		let off = on("speech", (event) => seen.push(event));
		sendEvent("speech", { type: "start", text: "Buy milk" });
		sendEvent("speech", { type: "word", start: 4, length: 4 });
		await Promise.resolve();
		off();

		expect(seen).toEqual([
			{ type: "start", text: "Buy milk" },
			{ type: "word", start: 4, length: 4 },
		]);
	});
});

describe("speech.transcribe", () => {
	test("sends the path and options and answers the transcript", async () => {
		let transcript: speech.Transcript = {
			text: "Buy milk",
			segments: [{ text: "Buy", start: 0, duration: 0.3, confidence: 0.9 }],
			language: "en-US",
			onDevice: true,
		};
		let native = stubNative({ "speech.transcribe": { value: transcript } });
		STUB.native = native;
		let result = await speech.transcribe("/tmp/memo.m4a", {
			language: "en-US",
			preferOnDevice: false,
		});

		expect(isSuccess(result) && result.data).toEqual(transcript);
		expect(native.calls[0]?.args).toEqual({
			path: "/tmp/memo.m4a",
			language: "en-US",
			preferOnDevice: false,
		});
	});

	test("keeps undeclared", async () => {
		STUB.native = stubNative({ "speech.transcribe": { error: { code: "undeclared" } } });
		let result = await speech.transcribe("/tmp/memo.m4a");

		expect(isFailure(result) && result.error.code).toBe("undeclared");
	});

	test("aborting cancels the transcription by its callId", async () => {
		let controller = new AbortController();
		let native = stubNative({
			"speech.transcribe": () => new Promise(() => {}),
			"speech.cancel": {},
		});
		STUB.native = native;
		let transcript = speech.transcribe("/tmp/memo.m4a", { signal: controller.signal });
		await Promise.resolve();
		controller.abort();
		let result = await transcript;

		expect(isFailure(result) && result.error.code).toBe("aborted");
		expect(native.calls[1]?.args).toEqual({ callId: native.calls[0]?.args.callId });
	});
});

describe("speech.listen", () => {
	test("yields each transcript for its id and ends after the final one", async () => {
		let native = stubNative({ "speech.listen": {}, "speech.cancel": {} });
		STUB.native = native;
		let dictation = await speech.listen({ language: "en-US" });
		expect(isSuccess(dictation)).toBe(true);
		if (!isSuccess(dictation)) return;
		let id = native.calls[0]?.args.id;
		sendEvent("speech-heard", { id: "other", text: "Not mine", final: false });
		sendEvent("speech-heard", { id, text: "Buy", final: false });
		sendEvent("speech-heard", { id, text: "Buy milk", final: true });
		let heard: speech.Dictation[] = [];
		for await (let entry of dictation.data) heard.push(entry);

		expect(heard).toEqual([
			{ text: "Buy", final: false },
			{ text: "Buy milk", final: true },
		]);
		expect(native.calls.map((message) => message.method)).toEqual(["listen", "cancel"]);
	});

	test("aborting ends the iterable and closes the microphone", async () => {
		let controller = new AbortController();
		let native = stubNative({ "speech.listen": {}, "speech.cancel": {} });
		STUB.native = native;
		let dictation = await speech.listen({ signal: controller.signal });
		expect(isSuccess(dictation)).toBe(true);
		if (!isSuccess(dictation)) return;
		sendEvent("speech-heard", { id: native.calls[0]?.args.id, text: "Buy", final: false });
		let heard: string[] = [];
		for await (let entry of dictation.data) {
			heard.push(entry.text);
			controller.abort();
		}

		expect(heard).toEqual(["Buy"]);
		expect(native.calls.map((message) => message.method)).toEqual(["listen", "cancel"]);
		expect(native.calls[1]?.args).toEqual({ callId: native.calls[0]?.args.callId });
	});

	test("aborting ends the iterable where AbortSignal.any is missing", async () => {
		vi.spyOn(AbortSignal, "any").mockImplementation(() => {
			throw new TypeError("not a function");
		});
		let controller = new AbortController();
		let native = stubNative({ "speech.listen": {}, "speech.cancel": {} });
		STUB.native = native;
		let dictation = await speech.listen({ signal: controller.signal });
		expect(isSuccess(dictation)).toBe(true);
		if (!isSuccess(dictation)) return;
		sendEvent("speech-heard", { id: native.calls[0]?.args.id, text: "Buy", final: false });
		let heard: string[] = [];
		for await (let entry of dictation.data) {
			heard.push(entry.text);
			controller.abort();
		}

		expect(heard).toEqual(["Buy"]);
		expect(native.calls[1]?.args).toEqual({ callId: native.calls[0]?.args.callId });
	});

	test("an aborted signal fails without reaching Swift", async () => {
		let native = stubNative({ "speech.listen": {} });
		STUB.native = native;
		let dictation = await speech.listen({ signal: AbortSignal.abort() });

		expect(isFailure(dictation) && dictation.error.code).toBe("aborted");
		expect(native.calls).toEqual([]);
	});

	test("an error from the Mac ends the iterable", async () => {
		let native = stubNative({ "speech.listen": {}, "speech.cancel": {} });
		STUB.native = native;
		let dictation = await speech.listen();
		expect(isSuccess(dictation)).toBe(true);
		if (!isSuccess(dictation)) return;
		sendEvent("speech-heard", { id: native.calls[0]?.args.id, error: "The microphone went away." });
		let heard: speech.Dictation[] = [];
		for await (let entry of dictation.data) heard.push(entry);

		expect(heard).toEqual([]);
	});

	test("fails to start with denied", async () => {
		STUB.native = stubNative({ "speech.listen": { error: { code: "denied" } } });
		let dictation = await speech.listen();

		expect(isFailure(dictation) && dictation.error.code).toBe("denied");
	});
});
