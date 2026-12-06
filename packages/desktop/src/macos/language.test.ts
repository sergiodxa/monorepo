/**
 * Tests for the language wrappers: the arguments each sends and the codes translation
 * answers when a language is missing or the Mac is too old.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isFailure, isSuccess } from "@sdxc/result";
import { afterEach, describe, expect, test } from "vitest";

import type { NativeStub } from "../test.js";

import { stubNative } from "../test.js";

import * as language from "./language.js";

/** The stub each test installs, removed after it. */
const STUB: { native?: NativeStub } = {};

afterEach(() => STUB.native?.restore());

describe("language", () => {
	test("detect answers the language and its alternatives", async () => {
		let detection: language.Detection = {
			language: "es",
			confidence: 0.92,
			alternatives: [{ language: "pt", confidence: 0.05 }],
		};
		let native = stubNative({ "language.detect": { value: detection } });
		STUB.native = native;
		let result = await language.detect("Hola, ¿cómo estás?", { limit: 2 });

		expect(isSuccess(result) && result.data).toEqual(detection);
		expect(native.calls[0]?.args).toEqual({ text: "Hola, ¿cómo estás?", limit: 2 });
	});

	test("tokenize and entities answer spans that slice the text", async () => {
		let text = "Ada Lovelace met Babbage in London.";
		STUB.native = stubNative({
			"language.tokenize": { value: [{ text: "Ada", start: 0, end: 3 }] },
			"language.entities": {
				value: [
					{ text: "Ada Lovelace", start: 0, end: 12, type: "person" },
					{ text: "London", start: 28, end: 34, type: "place" },
				],
			},
		});
		let tokens = await language.tokenize(text);
		let found = await language.entities(text);

		expect(isSuccess(tokens) && tokens.data[0]?.text).toBe("Ada");
		expect(
			isSuccess(found) && found.data.map((entity) => text.slice(entity.start, entity.end)),
		).toEqual(["Ada Lovelace", "London"]);
	});

	test("sentiment, embedding and similarity send their texts", async () => {
		let native = stubNative({
			"language.sentiment": { value: 0.6 },
			"language.embedding": { value: [0.1, 0.2] },
			"language.similarity": { value: 0.8 },
		});
		STUB.native = native;
		await language.sentiment("What a lovely day");
		await language.embedding("a note", { language: "en" });
		let similar = await language.similarity("cats", "kittens");

		expect(isSuccess(similar) && similar.data).toBe(0.8);
		expect(native.calls.map((message) => message.args)).toEqual([
			{ text: "What a lovely day" },
			{ text: "a note", language: "en" },
			{ text: "cats", other: "kittens" },
		]);
	});

	test("translate answers the translation and keeps not-installed", async () => {
		STUB.native = stubNative({
			"language.translate": (args) =>
				args.to === "ja"
					? { error: { code: "not-installed", message: "Download Japanese." } }
					: { value: { text: "Hello", from: "es", to: "en" } },
		});
		let done = await language.translate("Hola", { to: "en" });
		let missing = await language.translate("Hola", { from: "es", to: "ja" });

		expect(isSuccess(done) && done.data).toEqual({ text: "Hello", from: "es", to: "en" });
		expect(isFailure(missing) && missing.error.code).toBe("not-installed");
	});

	test("translationStatus and availableLanguages", async () => {
		let native = stubNative({
			"language.translationStatus": { value: "supported" },
			"language.availableLanguages": { value: ["en", "es"] },
		});
		STUB.native = native;
		let status = await language.translationStatus("en", "es");
		let languages = await language.availableLanguages();

		expect(isSuccess(status) && status.data).toBe("supported");
		expect(isSuccess(languages) && languages.data).toEqual(["en", "es"]);
		expect(native.calls[0]?.args).toEqual({ from: "en", to: "es" });
	});
});
