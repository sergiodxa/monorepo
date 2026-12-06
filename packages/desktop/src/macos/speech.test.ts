/**
 * Tests for the speech wrappers: the options `say` sends, how a stopped reading
 * settles, and the voices answered.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isFailure, isSuccess } from "@sdxc/result";
import { afterEach, describe, expect, test } from "vitest";

import type { NativeStub } from "../test.js";

import { stubNative } from "../test.js";

import * as speech from "./speech.js";

/** The stub each test installs, removed after it. */
const STUB: { native?: NativeStub } = {};

afterEach(() => STUB.native?.restore());

describe("speech", () => {
	test("say sends the text with its options and answers how it ended", async () => {
		let native = stubNative({ "speech.say": { value: { finished: false } } });
		STUB.native = native;
		let result = await speech.say("Hello", { voice: "com.apple.voice.Samantha", rate: 1.2 });

		expect(isSuccess(result) && result.data).toEqual({ finished: false });
		expect(native.calls[0]?.args).toEqual({
			text: "Hello",
			voice: "com.apple.voice.Samantha",
			rate: 1.2,
		});
	});

	test("say maps a missing voice to not-found", async () => {
		STUB.native = stubNative({ "speech.say": { error: { code: "not-found" } } });
		let result = await speech.say("Hello", { voice: "missing" });

		expect(isFailure(result) && result.error.code).toBe("not-found");
	});

	test("stop, speaking and voices call their methods", async () => {
		let voice: speech.Voice = {
			id: "com.apple.voice.Samantha",
			name: "Samantha",
			language: "en-US",
			quality: "enhanced",
		};
		let native = stubNative({
			"speech.stop": { value: null },
			"speech.speaking": { value: true },
			"speech.voices": { value: [voice] },
		});
		STUB.native = native;
		await speech.stop();
		let speaking = await speech.speaking();
		let voices = await speech.voices();

		expect(native.calls.map((message) => message.method)).toEqual(["stop", "speaking", "voices"]);
		expect(isSuccess(speaking) && speaking.data).toBe(true);
		expect(isSuccess(voices) && voices.data).toEqual([voice]);
	});

	test("transcribe sends the path and options and answers the transcript", async () => {
		let transcript: speech.Transcript = {
			text: "Buy milk",
			segments: [{ text: "Buy", start: 0, duration: 0.3, confidence: 0.9 }],
			language: "en-US",
			onDevice: true,
		};
		let native = stubNative({ "speech.transcribe": { value: transcript } });
		STUB.native = native;
		let result = await speech.transcribe("/tmp/memo.m4a", { language: "en-US" });

		expect(isSuccess(result) && result.data).toEqual(transcript);
		expect(native.calls[0]?.args).toEqual({ path: "/tmp/memo.m4a", language: "en-US" });
	});

	test("transcribe keeps undeclared", async () => {
		STUB.native = stubNative({ "speech.transcribe": { error: { code: "undeclared" } } });
		let result = await speech.transcribe("/tmp/memo.m4a");

		expect(isFailure(result) && result.error.code).toBe("undeclared");
	});
});
