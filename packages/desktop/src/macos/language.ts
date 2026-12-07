/**
 * Language tools that run on the Mac: the languages the user prefers, which language a text is
 * in, its words with their lemma and part of speech, its paragraphs, the names it mentions, its
 * sentiment, sentence embeddings, and translation between languages the user installed.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Result } from "@sdxc/result";

import { isFailure, success } from "@sdxc/result";

import { base64ToBuffer } from "../base64.js";

import type { NativeError } from "./call.js";

import { call } from "./call.js";

declare module "./events.js" {
	interface DesktopEvents {
		/** The user changed their preferred languages in System Settings. */
		language: { languages: string[] };
	}
}

/** A language guess. */
export interface LanguageGuess {
	/** A BCP 47 tag such as `"en"` or `"zh-Hant"`. */
	language: string;
	/** From 0 to 1. */
	confidence: number;
}

/** What `detect` may assume about the text. */
export interface DetectOptions {
	/** @default 5 */
	limit?: number;
	/** The only languages to answer, as BCP 47 tags. */
	languages?: string[];
	/** How likely each language is before reading the text, from 0 to 1, for short texts. */
	hints?: Record<string, number>;
}

/** A piece of the text with its UTF-16 offsets, so `text.slice(start, end)` returns it. */
export interface Span {
	text: string;
	start: number;
	end: number;
}

/** A word's grammatical class; `other` covers words NaturalLanguage tags with none of these. */
export type PartOfSpeech =
	| "noun"
	| "verb"
	| "adjective"
	| "adverb"
	| "pronoun"
	| "determiner"
	| "particle"
	| "preposition"
	| "number"
	| "conjunction"
	| "interjection"
	| "classifier"
	| "idiom"
	| "other";

/** A word with its dictionary form, which groups `ran` and `running` under `run` for search. */
export interface Word extends Span {
	/** `null` for a word the language's lexicon lacks, such as a name. */
	lemma: string | null;
	partOfSpeech: PartOfSpeech;
}

/** A name found in the text. */
export interface Entity extends Span {
	type: "person" | "place" | "organization";
}

/** The language a call reads the text in, detected from the text when left out. */
export interface LanguageOptions {
	language?: string;
}

/** The language of an embedding and how to stop it. */
export interface EmbeddingOptions extends LanguageOptions {
	signal?: AbortSignal;
}

/** A finished translation. */
export interface Translation {
	text: string;
	/** The source language, detected when the translator has no `from`. */
	from: string;
	to: string;
}

/**
 * Whether a language pair translates: `available` works now, `downloadable` needs its languages
 * downloaded in System Settings first, `unavailable` never does on this Mac.
 */
export type TranslationAvailability = "available" | "downloadable" | "unavailable";

/** The languages a translator reads and writes. */
export interface TranslatorOptions {
	/** Detected from each call's text when left out. */
	from?: string;
	to: string;
}

/** How to stop a translation. */
export interface TranslateOptions {
	signal?: AbortSignal;
}

/** One language pair, reused for every text it translates. */
export interface Translator {
	readonly from: string | undefined;
	readonly to: string;
	/**
	 * Whether the pair translates now; without `from`, the language of `sample` is the source,
	 * and the call fails with `invalid` when there is neither.
	 */
	availability(sample?: string): Promise<Result<TranslationAvailability, NativeError>>;
	/**
	 * `text` translated with no window or sheet. Needs macOS 26 (`unsupported` below) and both
	 * languages downloaded (`not-installed` until the user adds them in System Settings).
	 */
	translate(text: string, options?: TranslateOptions): Promise<Result<Translation, NativeError>>;
	/** Every text translated in one session, in order; without `from`, all share one language. */
	translate(
		texts: string[],
		options?: TranslateOptions,
	): Promise<Result<Translation[], NativeError>>;
}

/**
 * The languages the user prefers, most preferred first, as BCP 47 tags such as `"es-419"`; the
 * app's own language from System Settings › Language & Region › Applications leads the list.
 * Pass it to an `@sdxc/i18n` translator, which binds the first language the app supports.
 *
 * @example let languages = await language.preferredLanguages(); let { t } = translate(isSuccess(languages) ? languages.data : []);
 */
export async function preferredLanguages(): Promise<Result<string[], NativeError>> {
	return call<string[]>("language", "preferredLanguages");
}

/**
 * The languages `text` may be in, most likely first, at most `limit` of them; `[]` for a text
 * with no language, such as digits or an empty string.
 *
 * @example let [best] = isSuccess(guesses) ? guesses.data : [];
 */
export async function detect(
	text: string,
	options: DetectOptions = {},
): Promise<Result<LanguageGuess[], NativeError>> {
	return call<LanguageGuess[]>("language", "detect", { text, ...options });
}

/** Every word without spaces and punctuation, each with its lemma and part of speech. */
export async function words(
	text: string,
	options: LanguageOptions = {},
): Promise<Result<Word[], NativeError>> {
	return call<Word[]>("language", "words", { text, ...options });
}

/** The text's paragraphs, split at any line or paragraph separator and without them. */
export async function paragraphs(text: string): Promise<Result<Span[], NativeError>> {
	return call<Span[]>("language", "paragraphs", { text });
}

/** The people, places and organizations the text names, a full name joined into one entity. */
export async function entities(text: string): Promise<Result<Entity[], NativeError>> {
	return call<Entity[]>("language", "entities", { text });
}

/** How positive the text reads, from -1 to 1, its paragraphs averaged by length. */
export async function sentiment(text: string): Promise<Result<number, NativeError>> {
	return call<number>("language", "sentiment", { text });
}

/**
 * A sentence embedding, for search or clustering of the app's own records; an array of texts
 * answers one vector each from one model. Fails with `invalid` when the language cannot be
 * detected and `language` is unset, and `unsupported` when macOS has no embedding for it.
 *
 * @example let vectors = await language.embedding(notes.map((note) => note.body), { language: "en" });
 */
export async function embedding(
	text: string,
	options?: EmbeddingOptions,
): Promise<Result<Float32Array, NativeError>>;
export async function embedding(
	texts: string[],
	options?: EmbeddingOptions,
): Promise<Result<Float32Array[], NativeError>>;
export async function embedding(
	input: string | string[],
	options: EmbeddingOptions = {},
): Promise<Result<Float32Array | Float32Array[], NativeError>> {
	let { signal, ...rest } = options;
	let texts = typeof input === "string" ? [input] : input;
	let vectors = await call<string[]>("language", "embedding", { texts, ...rest }, { signal });
	if (isFailure(vectors)) return vectors;
	let decoded = vectors.data.map((vector) => new Float32Array(base64ToBuffer(vector)));
	return success(typeof input === "string" ? (decoded[0] ?? new Float32Array()) : decoded);
}

/**
 * The cosine similarity of `text` to `other`, from -1 to 1, or to each of `others` in order,
 * by sentence embeddings in one language. Fails like {@link embedding}.
 *
 * @example let scores = await language.similarity(query, notes.map((note) => note.title));
 */
export async function similarity(
	text: string,
	other: string,
	options?: EmbeddingOptions,
): Promise<Result<number, NativeError>>;
export async function similarity(
	text: string,
	others: string[],
	options?: EmbeddingOptions,
): Promise<Result<number[], NativeError>>;
export async function similarity(
	text: string,
	other: string | string[],
	options: EmbeddingOptions = {},
): Promise<Result<number | number[], NativeError>> {
	let { signal, ...rest } = options;
	let others = typeof other === "string" ? [other] : other;
	let scores = await call<number[]>(
		"language",
		"similarity",
		{ text, others, ...rest },
		{ signal },
	);
	if (isFailure(scores)) return scores;
	return success(typeof other === "string" ? (scores.data[0] ?? 0) : scores.data);
}

/**
 * Describes a language pair once, so each call passes only its text; creating one reaches
 * no native code, so it fits at module scope.
 *
 * @example const TO_ENGLISH = language.createTranslator({ to: "en" });
 * @example let english = await TO_ENGLISH.translate(note.body, { signal: request.signal });
 */
export function createTranslator({ from, to }: TranslatorOptions): Translator {
	let pair = from === undefined ? { to } : { from, to };

	function translate(
		text: string,
		options?: TranslateOptions,
	): Promise<Result<Translation, NativeError>>;
	function translate(
		texts: string[],
		options?: TranslateOptions,
	): Promise<Result<Translation[], NativeError>>;
	async function translate(
		input: string | string[],
		{ signal }: TranslateOptions = {},
	): Promise<Result<Translation | Translation[], NativeError>> {
		let texts = typeof input === "string" ? [input] : input;
		let done = await call<Translation[]>("language", "translate", { texts, ...pair }, { signal });
		if (isFailure(done) || typeof input !== "string") return done;
		let [first] = done.data;
		return first === undefined ? done : success(first);
	}

	return {
		from,
		to,
		availability: (sample) =>
			call<TranslationAvailability>("language", "translationAvailability", {
				...pair,
				...(sample === undefined ? {} : { sample }),
			}),
		translate,
	};
}

/** Every language translation supports, as BCP 47 tags; `[]` below macOS 15. */
export async function translationLanguages(): Promise<Result<string[], NativeError>> {
	return call<string[]>("language", "translationLanguages");
}
