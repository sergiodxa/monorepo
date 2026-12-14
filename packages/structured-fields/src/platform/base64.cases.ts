/**
 * What every `#platform/base64` codec must answer, written once and run on each runtime:
 * the threads pool, workerd, Chromium and a Bun child process. The vectors cover the
 * forgiving base64 rules RFC 9651 asks parsers to follow and the canonical form it writes.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { Base64Platform } from "./types.js";

/** One property a codec holds, as what was observed beside what must be. */
export interface Base64Case {
	name: string;
	run: (codec: Pick<Base64Platform, "decode" | "encode">) => { actual: unknown; expected: unknown };
}

/** Texts the forgiving algorithm accepts, with the bytes they decode to as hex. */
const VALID: Array<[text: string, hex: string]> = [
	["", ""],
	["AA==", "00"],
	["AA", "00"],
	["AAA=", "0000"],
	["AAA", "0000"],
	["AQID", "010203"],
	["AR==", "01"],
	["AQJ=", "0102"],
	["Zm9vYg", "666f6f62"],
	["+/+/", "fbffbf"],
	["//8=", "ffff"],
	["YR", "61"],
	["YWJ=", "6162"],
];

/** Texts it refuses: misplaced or excess padding, and a lone trailing character. */
const INVALID: string[] = [
	"A",
	"AAAAA",
	"A=AA",
	"AA=A",
	"=AAA",
	"AA=",
	"AAA==",
	"AA===",
	"====",
	"=",
	"AAAA=",
	"AAAA==",
	"Zm9vYmFy==",
];

/** RFC 4648's test vectors, plus bytes that use `+` and `/`. */
const ENCODED: Array<[text: string, base64: string]> = [
	["", ""],
	["f", "Zg=="],
	["fo", "Zm8="],
	["foo", "Zm9v"],
	["foob", "Zm9vYg=="],
	["fooba", "Zm9vYmE="],
	["foobar", "Zm9vYmFy"],
	["ûÿ¿", "+/+/"],
];

/** The characters a Byte Sequence may carry, for the exhaustive comparison with `atob`. */
const ALPHABET = ["A", "Q", "w", "/", "+", "=", "9"];

/**
 * @param bytes - Decoded bytes
 * @returns Their hex digits
 */
function toHex(bytes: Uint8Array | null): string | null {
	if (bytes === null) return null;
	let hex = "";
	for (let byte of bytes) hex += byte.toString(16).padStart(2, "0");
	return hex;
}

/**
 * @param text - Base64 text
 * @returns What `atob` decodes it to as hex, or `null` where it throws
 */
function atobHex(text: string): string | null {
	try {
		let binary = atob(text);
		let hex = "";
		for (let index = 0; index < binary.length; index++) {
			hex += binary.charCodeAt(index).toString(16).padStart(2, "0");
		}
		return hex;
	} catch {
		return null;
	}
}

/**
 * @param length - Up to how many characters
 * @returns Every text of that many characters or fewer over `ALPHABET`
 */
function shortTexts(length: number): string[] {
	let texts = [""];
	let level = [""];
	for (let size = 1; size <= length; size++) {
		level = level.flatMap((prefix) => ALPHABET.map((char) => prefix + char));
		texts.push(...level);
	}
	return texts;
}

/** Every case, in a fixed order. */
export const BASE64_CASES: Base64Case[] = [
	{
		name: "decodes padded and unpadded text and nonzero pad bits",
		run: (codec) => ({
			actual: VALID.map(([text]) => toHex(codec.decode(text))),
			expected: VALID.map(([, hex]) => hex),
		}),
	},
	{
		name: "refuses misplaced padding and a lone trailing character",
		run: (codec) => ({
			actual: INVALID.filter((text) => codec.decode(text) !== null),
			expected: [],
		}),
	},
	{
		name: "decodes every short text as atob does",
		run: (codec) => ({
			actual: shortTexts(5).filter((text) => toHex(codec.decode(text)) !== atobHex(text)),
			expected: [],
		}),
	},
	{
		name: "encodes padded standard base64",
		run: (codec) => ({
			actual: ENCODED.map(([text]) =>
				codec.encode(Uint8Array.from(text, (char) => char.charCodeAt(0))),
			),
			expected: ENCODED.map(([, base64]) => base64),
		}),
	},
	{
		name: "round-trips every length up to 300 bytes",
		run: (codec) => {
			let failed: number[] = [];
			for (let length = 0; length <= 300; length++) {
				let bytes = Uint8Array.from({ length }, (_, index) => (index * 151 + length) & 0xff);
				if (toHex(codec.decode(codec.encode(bytes))) !== toHex(bytes)) failed.push(length);
			}
			return { actual: failed, expected: [] };
		},
	},
	{
		name: "decodes into a plain Uint8Array that owns its buffer",
		run: (codec) => {
			let bytes = codec.decode("AQID");
			return {
				actual: {
					plain: Object.getPrototypeOf(bytes) === Uint8Array.prototype,
					offset: bytes?.byteOffset,
					size: bytes?.buffer.byteLength,
				},
				expected: { plain: true, offset: 0, size: 3 },
			};
		},
	},
];
