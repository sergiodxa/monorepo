/**
 * What the encoder writes for text under every `#platform/text` variant, written once and run
 * on each runtime: the threads pool, workerd, Chromium and a Bun child process. The strings
 * cross every head width in one- to four-byte UTF-8, hold 0xEF lead bytes of their own, and
 * hide lone surrogates the encoder must refuse.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import { isFailure } from "@sdxc/result";

import { encode } from "../encode.js";

import type { TextPlatform } from "./types.js";

/** One string, with the CBOR text item it encodes to as hex, or the failure's code. */
export interface TextCase {
	name: string;
	value: string;
	expected: string;
}

/** Lengths in code units on both sides of the encoder's own loop and of every head width. */
const LENGTHS = [1, 23, 24, 25, 64, 65, 66, 255, 256, 400, 70_000];

/** Repeating units, each a different UTF-8 width; the emoji is a surrogate pair. */
const ALPHABETS: [string, string][] = [
	["ASCII", "cbor "],
	["two-byte", "é"],
	["three-byte", "日"],
	["mixed", "café 日本 🎉 "],
	["replacement character", "�"],
];

/**
 * Writes the hex of a CBOR text item from the platform's own `TextEncoder`, independent of the
 * code under test.
 *
 * @param value A well-formed string.
 * @returns The item's bytes as hex.
 */
function reference(value: string): string {
	let body = new TextEncoder().encode(value);
	let length = body.length;
	let head: number[];
	if (length < 24) head = [0x60 | length];
	else if (length < 0x100) head = [0x78, length];
	else if (length < 0x10000) head = [0x79, length >> 8, length & 0xff];
	else head = [0x7a, length >>> 24, (length >> 16) & 0xff, (length >> 8) & 0xff, length & 0xff];
	return hex(Uint8Array.of(...head)) + hex(body);
}

/**
 * Formats bytes as lowercase hex.
 *
 * @param bytes The bytes.
 * @returns Two digits per byte.
 */
function hex(bytes: Uint8Array): string {
	let digits = "";
	for (let byte of bytes) digits += byte.toString(16).padStart(2, "0");
	return digits;
}

/**
 * Repeats `unit` up to exactly `length` code units, never splitting a surrogate pair.
 *
 * @param unit The repeating text.
 * @param length Code units wanted.
 * @returns The string.
 */
function fill(unit: string, length: number): string {
	let text = unit.repeat(Math.ceil(length / unit.length) + 1).slice(0, length);
	let last = text.charCodeAt(text.length - 1);
	return last >= 0xd800 && last <= 0xdbff ? `${text.slice(0, -1)}x` : text;
}

/** Every case, its expectation taken from {@link reference}. */
export const TEXT_CASES: TextCase[] = [
	...ALPHABETS.flatMap(([name, unit]) =>
		LENGTHS.map((length) => {
			let value = fill(unit, length);
			return { name: `${name}, ${length} code units`, value, expected: reference(value) };
		}),
	),
	...[10, 40, 100].flatMap((length) => [
		{
			name: `a lone high surrogate after ${length} code units`,
			value: `${"a".repeat(length)}\uD800`,
			expected: "unencodable",
		},
		{
			name: `a lone low surrogate after ${length} code units`,
			value: `${"a".repeat(length)}\uDC00b`,
			expected: "unencodable",
		},
		{
			name: `a lone surrogate beside U+FFFD after ${length} code units`,
			value: `${"\uFFFD".repeat(length)}\uDBFF\uFFFD`,
			expected: "unencodable",
		},
		{
			name: `a lone surrogate among accented text and emoji, ${length} code units in`,
			value: `${fill("café 🎉 ", length)}\uD83C ${fill("über ", 80)}`,
			expected: "unencodable",
		},
	]),
];

/**
 * Encodes the case's string through `encode`, as callers do.
 *
 * @param entry The case.
 * @returns The item as hex, or the failure's code.
 */
export function throughEncode(entry: TextCase): string {
	let result = encode(entry.value);
	return isFailure(result) ? result.error.code : hex(result.data);
}

/**
 * Writes a case's string with one variant at an offset inside a larger buffer, as the encoder
 * does, and checks the bytes before it stay untouched.
 *
 * @param variant The variant.
 * @param entry The case.
 * @returns The written bytes as hex, "unencodable" for a refusal, or a note naming the byte
 *   written out of place.
 */
export function throughVariant(variant: TextPlatform, entry: TextCase): string {
	let at = 5;
	let buffer = new Uint8Array(at + entry.value.length * 3 + 1).fill(0xaa);
	let written = variant.writeUtf8(buffer, entry.value, at);
	for (let index = 0; index < at; index++) {
		if (buffer[index] !== 0xaa) return `byte ${index} overwritten`;
	}
	if (written < 0) return "unencodable";
	return hex(buffer.subarray(at, at + written));
}

/**
 * The hex of a case's UTF-8 bytes alone, without the item head, or "unencodable".
 *
 * @param entry The case.
 * @returns The body as hex.
 */
export function bodyOf(entry: TextCase): string {
	if (entry.expected === "unencodable") return entry.expected;
	return hex(new TextEncoder().encode(entry.value));
}
