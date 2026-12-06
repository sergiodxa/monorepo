/**
 * Language tools that run on the Mac: which language a text is in, its words and sentences,
 * the people, places and organizations it names, its sentiment, sentence embeddings, and
 * translation between languages the user installed.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Result } from "@sdxc/result";

import type { NativeError } from "./call.js";

import { call } from "./call.js";

/** A language guess. */
export interface LanguageGuess {
	/** A BCP 47 tag such as `"en"` or `"zh-Hant"`. */
	language: string;
	/** From 0 to 1. */
	confidence: number;
}

/** The most likely language and the next guesses; `language` is `null` for text with none. */
export interface Detection {
	language: string | null;
	confidence: number;
	alternatives: LanguageGuess[];
}

/** A piece of the text with its UTF-16 offsets, so `text.slice(start, end)` returns it. */
export interface Span {
	text: string;
	start: number;
	end: number;
}

/** A name found in the text. */
export interface Entity extends Span {
	type: "person" | "place" | "organization";
}

/** A finished translation. */
export interface Translation {
	text: string;
	/** The source language, detected when `from` was left out. */
	from: string;
	to: string;
}

/**
 * Whether a language pair translates: `installed` works now, `supported` needs its languages
 * downloaded in System Settings first, `unsupported` never does.
 */
export type TranslationStatus = "installed" | "supported" | "unsupported";

/** The language `text` is written in, with up to `limit - 1` alternatives. */
export async function detect(
	text: string,
	options: {
		/** @default 5 */
		limit?: number;
	} = {},
): Promise<Result<Detection, NativeError>> {
	return call<Detection>("language", "detect", { text, ...options });
}

/** The text split into words (without spaces and punctuation), sentences or paragraphs. */
export async function tokenize(
	text: string,
	options: {
		/** @default "word" */
		unit?: "word" | "sentence" | "paragraph";
	} = {},
): Promise<Result<Span[], NativeError>> {
	return call<Span[]>("language", "tokenize", { text, ...options });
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
 * A sentence embedding for `text`, for search or clustering of the app's own records.
 * Fails with `unsupported` for a language macOS has no embedding for.
 */
export async function embedding(
	text: string,
	options: { language?: string } = {},
): Promise<Result<number[], NativeError>> {
	return call<number[]>("language", "embedding", { text, ...options });
}

/** The cosine similarity of two texts' sentence embeddings, from -1 to 1. */
export async function similarity(
	text: string,
	other: string,
	options: { language?: string } = {},
): Promise<Result<number, NativeError>> {
	return call<number>("language", "similarity", { text, other, ...options });
}

/**
 * `text` translated to `to`, with no window or sheet. Needs macOS 26 (`unsupported` below)
 * and both languages downloaded (`not-installed` until the user adds them in System Settings).
 */
export async function translate(
	text: string,
	options: { from?: string; to: string },
): Promise<Result<Translation, NativeError>> {
	return call<Translation>("language", "translate", { text, ...options });
}

/** Whether `from` translates to `to` now, after a download, or never. */
export async function translationStatus(
	from: string,
	to: string,
): Promise<Result<TranslationStatus, NativeError>> {
	return call<TranslationStatus>("language", "translationStatus", { from, to });
}

/** Every language translation supports, as BCP 47 tags; `[]` below macOS 15. */
export async function availableLanguages(): Promise<Result<string[], NativeError>> {
	return call<string[]>("language", "availableLanguages");
}
