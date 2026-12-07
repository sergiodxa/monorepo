/**
 * Tests for the language wrappers: the arguments each sends, embeddings read into
 * `Float32Array`s, one or many texts per call, and the codes translation answers.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isFailure, isSuccess } from "@sdxc/result";
import { afterEach, describe, expect, test } from "vitest";

import type { NativeStub } from "../test.js";

import { bytesToBase64 } from "../base64.js";
import { sendEvent, stubNative } from "../test.js";

import { on } from "./events.js";
import * as language from "./language.js";

/** The stub each test installs, removed after it. */
const STUB: { native?: NativeStub } = {};

afterEach(() => STUB.native?.restore());

/** A vector in the wire form the host answers: little-endian float32 bytes as base64. */
function wireVector(values: number[]): string {
	return bytesToBase64(new Uint8Array(new Float32Array(values).buffer));
}

describe("language", () => {
	test("preferredLanguages answers the Mac's list and the language event delivers a new one", async () => {
		STUB.native = stubNative({ "language.preferredLanguages": { value: ["es-419", "en-US"] } });
		let languages = await language.preferredLanguages();
		let seen: string[][] = [];
		let stop = on("language", ({ languages: next }) => seen.push(next));
		sendEvent("language", { languages: ["en-US"] });
		await Promise.resolve();
		stop();

		expect(isSuccess(languages) && languages.data).toEqual(["es-419", "en-US"]);
		expect(seen).toEqual([["en-US"]]);
	});

	test("detect answers a ranked list and sends what it may assume", async () => {
		let guesses: language.LanguageGuess[] = [
			{ language: "es", confidence: 0.92 },
			{ language: "pt", confidence: 0.05 },
		];
		let native = stubNative({ "language.detect": { value: guesses } });
		STUB.native = native;
		let result = await language.detect("Hola", {
			limit: 2,
			languages: ["es", "pt"],
			hints: { es: 0.8 },
		});

		expect(isSuccess(result) && result.data).toEqual(guesses);
		expect(native.calls[0]?.args).toEqual({
			text: "Hola",
			limit: 2,
			languages: ["es", "pt"],
			hints: { es: 0.8 },
		});
	});

	test("words, paragraphs and entities answer spans that slice the text", async () => {
		let text = "Ada Lovelace ran.\nIn London.";
		let native = stubNative({
			"language.words": {
				value: [{ text: "ran", start: 13, end: 16, lemma: "run", partOfSpeech: "verb" }],
			},
			"language.paragraphs": {
				value: [
					{ text: "Ada Lovelace ran.", start: 0, end: 17 },
					{ text: "In London.", start: 18, end: 28 },
				],
			},
			"language.entities": {
				value: [
					{ text: "Ada Lovelace", start: 0, end: 12, type: "person" },
					{ text: "London", start: 21, end: 27, type: "place" },
				],
			},
		});
		STUB.native = native;
		let words = await language.words(text, { language: "en" });
		let paragraphs = await language.paragraphs(text);
		let found = await language.entities(text);
		let slices = (spans: language.Span[]) => spans.map((span) => text.slice(span.start, span.end));

		expect(isSuccess(words) && words.data[0]?.lemma).toBe("run");
		expect(isSuccess(words) && slices(words.data)).toEqual(["ran"]);
		expect(isSuccess(paragraphs) && slices(paragraphs.data)).toEqual([
			"Ada Lovelace ran.",
			"In London.",
		]);
		expect(isSuccess(found) && slices(found.data)).toEqual(["Ada Lovelace", "London"]);
		expect(native.calls[0]?.args).toEqual({ text, language: "en" });
	});

	test("sentiment sends its text", async () => {
		let native = stubNative({ "language.sentiment": { value: 0.6 } });
		STUB.native = native;
		let mood = await language.sentiment("What a lovely day");

		expect(isSuccess(mood) && mood.data).toBe(0.6);
		expect(native.calls[0]?.args).toEqual({ text: "What a lovely day" });
	});

	test("embedding reads one text or many into Float32Arrays", async () => {
		let native = stubNative({
			"language.embedding": (args) => ({
				value: (args.texts as string[]).map((_, index) => wireVector([index, 0.5])),
			}),
		});
		STUB.native = native;
		let one = await language.embedding("a note", { language: "en" });
		let many = await language.embedding(["a", "b"]);

		expect(isSuccess(one) && Array.from(one.data)).toEqual([0, 0.5]);
		expect(isSuccess(many) && many.data.map((vector) => Array.from(vector))).toEqual([
			[0, 0.5],
			[1, 0.5],
		]);
		expect(native.calls.map((message) => message.args)).toEqual([
			{ texts: ["a note"], language: "en" },
			{ texts: ["a", "b"] },
		]);
	});

	test("embedding keeps the code for a text whose language cannot be detected", async () => {
		STUB.native = stubNative({
			"language.embedding": { error: { code: "invalid", message: "Pass language." } },
		});
		let vector = await language.embedding("1234");

		expect(isFailure(vector) && vector.error.code).toBe("invalid");
	});

	test("similarity answers one score for a text and one per text for an array", async () => {
		let native = stubNative({
			"language.similarity": (args) => ({
				value: (args.others as string[]).map((_, index) => (index === 0 ? 0.8 : 0.25)),
			}),
		});
		STUB.native = native;
		let one = await language.similarity("cats", "kittens");
		let many = await language.similarity("cats", ["kittens", "dogs"], { language: "en" });

		expect(isSuccess(one) && one.data).toBe(0.8);
		expect(isSuccess(many) && many.data).toEqual([0.8, 0.25]);
		expect(native.calls.map((message) => message.args)).toEqual([
			{ text: "cats", others: ["kittens"] },
			{ text: "cats", others: ["kittens", "dogs"], language: "en" },
		]);
	});

	test("an aborted signal fails embedding with aborted before reaching the host", async () => {
		let native = stubNative({ "language.embedding": { value: [] } });
		STUB.native = native;
		let vector = await language.embedding("a note", { signal: AbortSignal.abort() });

		expect(isFailure(vector) && vector.error.code).toBe("aborted");
		expect(native.calls).toEqual([]);
	});

	test("a translator translates one text or many and keeps not-installed", async () => {
		let native = stubNative({
			"language.translate": (args) =>
				args.to === "ja"
					? { error: { code: "not-installed", message: "Download Japanese." } }
					: {
							value: (args.texts as string[]).map((text) => ({
								text: text.toUpperCase(),
								from: "es",
								to: "en",
							})),
						},
		});
		STUB.native = native;
		let english = language.createTranslator({ to: "en" });
		let one = await english.translate("hola");
		let many = await english.translate(["hola", "adiós"]);
		let missing = await language.createTranslator({ from: "es", to: "ja" }).translate("hola");

		expect(isSuccess(one) && one.data).toEqual({ text: "HOLA", from: "es", to: "en" });
		expect(isSuccess(many) && many.data.map((done) => done.text)).toEqual(["HOLA", "ADIÓS"]);
		expect(isFailure(missing) && missing.error.code).toBe("not-installed");
		expect(native.calls[0]?.args).toEqual({ texts: ["hola"], to: "en" });
		expect(native.calls[2]?.args).toEqual({ texts: ["hola"], from: "es", to: "ja" });
	});

	test("a translator's availability sends its pair and a sample when given", async () => {
		let native = stubNative({ "language.translationAvailability": { value: "downloadable" } });
		STUB.native = native;
		let status = await language.createTranslator({ from: "en", to: "es" }).availability();
		await language.createTranslator({ to: "es" }).availability("Good morning");

		expect(isSuccess(status) && status.data).toBe("downloadable");
		expect(native.calls.map((message) => message.args)).toEqual([
			{ from: "en", to: "es" },
			{ to: "es", sample: "Good morning" },
		]);
	});

	test("translationLanguages answers the host's tags", async () => {
		STUB.native = stubNative({ "language.translationLanguages": { value: ["en", "es"] } });
		let languages = await language.translationLanguages();

		expect(isSuccess(languages) && languages.data).toEqual(["en", "es"]);
	});
});
