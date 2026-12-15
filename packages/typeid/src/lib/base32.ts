/**
 * Crockford Base32 encoding and decoding for TypeID suffixes, mapping
 * between UUID strings and their 26-character Base32 representation.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { assertUUID } from "@sdxc/uuid";

import { InvalidBase32CharacterError, InvalidBase32StringError } from "./errors.js";

export type Base32 = string & { __base32: never };

/** Crockford's Base32 alphabet used by the TypeID specification. */
const ALPHABET = "0123456789abcdefghjkmnpqrstvwxyz";

/** Character code of each Base32 digit, so an encoder writes a string from codes in one call. */
const ALPHABET_CODES = Uint8Array.from(ALPHABET, (character) => character.charCodeAt(0));

/**
 * Base32 digit by character code, `-1` for a code outside the alphabet. A code past the table
 * reads `undefined`, so `>= 0` refuses it along with every other non-digit.
 */
const DIGIT = Int8Array.from({ length: 128 }, (_, code) =>
	ALPHABET.indexOf(String.fromCharCode(code)),
);

/** Lowercase hex digit by ASCII code, `-1` for every other character. */
const NIBBLE = Int8Array.from({ length: 128 }, (_, code) => {
	if (code >= 48 && code <= 57) return code - 48;
	if (code >= 97 && code <= 102) return code - 87;
	return -1;
});

/** Character code of each lowercase hex digit, so a decoder writes the UUID from codes. */
const HEX_CODES = Uint8Array.from("0123456789abcdef", (character) => character.charCodeAt(0));

/** Character code of the UUID group separator. */
const HYPHEN = 45;

/** Maximum allowed value for the first character (prevents 128-bit overflow). */
const MAX_FIRST_CHARACTER = 7;

/** Number of Base32 characters used to encode UUID values. */
const SUFFIX_LENGTH = 26;

/**
 * Whether the 26 characters of `text` from `start` are a TypeID suffix: Base32 digits whose
 * first is at most 7, so the value fits in 128 bits. The caller checks that 26 characters exist.
 */
export function isSuffixAt(text: string, start: number): boolean {
	let first = DIGIT[text.charCodeAt(start)]!;
	if (!(first >= 0 && first <= MAX_FIRST_CHARACTER)) return false;
	for (let index = start + 1; index < start + SUFFIX_LENGTH; index++) {
		if (!(DIGIT[text.charCodeAt(index)]! >= 0)) return false;
	}
	return true;
}

/**
 * Throws the error the first invalid character of a suffix earns, reading positions in order so
 * an overflowing first digit is reported before a later bad character.
 *
 * @throws {InvalidBase32StringError} For a wrong length or a first digit past 7.
 * @throws {InvalidBase32CharacterError} For a character outside the alphabet.
 */
function throwSuffixError(base32: string): never {
	if (base32.length !== SUFFIX_LENGTH) throw new InvalidBase32StringError();
	for (let position = 0; position < SUFFIX_LENGTH; position++) {
		let digit = DIGIT[base32.charCodeAt(position)]!;
		if (!(digit >= 0)) throw new InvalidBase32CharacterError(base32[position] ?? "");
		if (position === 0 && digit > MAX_FIRST_CHARACTER) throw new InvalidBase32StringError();
	}
	throw new InvalidBase32StringError();
}

/**
 * Encodes a UUID string into a 26-character TypeID Base32 suffix.
 * @param string UUID string to encode.
 * @returns Encoded TypeID Base32 suffix.
 * @throws {InvalidUUIDFormatError} If the UUID is not in canonical lowercase format.
 * @throws {InvalidUUIDLengthError} If the UUID does not have 36 characters.
 * @throws {InvalidUUIDTypeError} If the UUID is not a string.
 * @example
 * let suffix = encode("01890a5d-ac96-774b-bcce-b302099a8057");
 * // "01h455vb4pex5vsknk084sn02q"
 */
export function encode(string: string): Base32 {
	if (
		typeof string !== "string" ||
		string.length !== 36 ||
		string.charCodeAt(8) !== HYPHEN ||
		string.charCodeAt(13) !== HYPHEN ||
		string.charCodeAt(18) !== HYPHEN ||
		string.charCodeAt(23) !== HYPHEN
	) {
		assertUUID(string);
	}

	let n0 = nibbleAt(string, 0);
	let n1 = nibbleAt(string, 1);
	let n2 = nibbleAt(string, 2);
	let n3 = nibbleAt(string, 3);
	let n4 = nibbleAt(string, 4);
	let n5 = nibbleAt(string, 5);
	let n6 = nibbleAt(string, 6);
	let n7 = nibbleAt(string, 7);
	let n8 = nibbleAt(string, 9);
	let n9 = nibbleAt(string, 10);
	let n10 = nibbleAt(string, 11);
	let n11 = nibbleAt(string, 12);
	let n12 = nibbleAt(string, 14);
	let n13 = nibbleAt(string, 15);
	let n14 = nibbleAt(string, 16);
	let n15 = nibbleAt(string, 17);
	let n16 = nibbleAt(string, 19);
	let n17 = nibbleAt(string, 20);
	let n18 = nibbleAt(string, 21);
	let n19 = nibbleAt(string, 22);
	let n20 = nibbleAt(string, 24);
	let n21 = nibbleAt(string, 25);
	let n22 = nibbleAt(string, 26);
	let n23 = nibbleAt(string, 27);
	let n24 = nibbleAt(string, 28);
	let n25 = nibbleAt(string, 29);
	let n26 = nibbleAt(string, 30);
	let n27 = nibbleAt(string, 31);
	let n28 = nibbleAt(string, 32);
	let n29 = nibbleAt(string, 33);
	let n30 = nibbleAt(string, 34);
	let n31 = nibbleAt(string, 35);

	if (
		(n0 |
			n1 |
			n2 |
			n3 |
			n4 |
			n5 |
			n6 |
			n7 |
			n8 |
			n9 |
			n10 |
			n11 |
			n12 |
			n13 |
			n14 |
			n15 |
			n16 |
			n17 |
			n18 |
			n19 |
			n20 |
			n21 |
			n22 |
			n23 |
			n24 |
			n25 |
			n26 |
			n27 |
			n28 |
			n29 |
			n30 |
			n31) <
		0
	) {
		assertUUID(string);
	}

	let b0 = (n0 << 4) | n1;
	let b1 = (n2 << 4) | n3;
	let b2 = (n4 << 4) | n5;
	let b3 = (n6 << 4) | n7;
	let b4 = (n8 << 4) | n9;
	let b5 = (n10 << 4) | n11;
	let b6 = (n12 << 4) | n13;
	let b7 = (n14 << 4) | n15;
	let b8 = (n16 << 4) | n17;
	let b9 = (n18 << 4) | n19;
	let b10 = (n20 << 4) | n21;
	let b11 = (n22 << 4) | n23;
	let b12 = (n24 << 4) | n25;
	let b13 = (n26 << 4) | n27;
	let b14 = (n28 << 4) | n29;
	let b15 = (n30 << 4) | n31;
	let a = ALPHABET_CODES;

	return String.fromCharCode(
		a[b0 >> 5]!,
		a[b0 & 31]!,
		a[b1 >> 3]!,
		a[((b1 & 7) << 2) | (b2 >> 6)]!,
		a[(b2 >> 1) & 31]!,
		a[((b2 & 1) << 4) | (b3 >> 4)]!,
		a[((b3 & 15) << 1) | (b4 >> 7)]!,
		a[(b4 >> 2) & 31]!,
		a[((b4 & 3) << 3) | (b5 >> 5)]!,
		a[b5 & 31]!,
		a[b6 >> 3]!,
		a[((b6 & 7) << 2) | (b7 >> 6)]!,
		a[(b7 >> 1) & 31]!,
		a[((b7 & 1) << 4) | (b8 >> 4)]!,
		a[((b8 & 15) << 1) | (b9 >> 7)]!,
		a[(b9 >> 2) & 31]!,
		a[((b9 & 3) << 3) | (b10 >> 5)]!,
		a[b10 & 31]!,
		a[b11 >> 3]!,
		a[((b11 & 7) << 2) | (b12 >> 6)]!,
		a[(b12 >> 1) & 31]!,
		a[((b12 & 1) << 4) | (b13 >> 4)]!,
		a[((b13 & 15) << 1) | (b14 >> 7)]!,
		a[(b14 >> 2) & 31]!,
		a[((b14 & 3) << 3) | (b15 >> 5)]!,
		a[b15 & 31]!,
	) as Base32;
}

/**
 * The hex digit at `at` of a UUID candidate, negative for anything else: a code past ASCII sets
 * the sign through `-(code >> 7)`, so one `< 0` test over every digit validates the whole UUID.
 */
function nibbleAt(uuid: string, at: number) {
	let code = uuid.charCodeAt(at);
	return NIBBLE[code & 127]! | -(code >> 7);
}

/**
 * Decodes a 26-character TypeID Base32 suffix into a UUID string.
 * @param base32 Base32 suffix to decode.
 * @returns Decoded UUID string.
 * @throws {InvalidBase32CharacterError} If the suffix contains invalid Base32 characters.
 * @throws {InvalidBase32StringError} If the suffix overflows 128 bits or has an invalid shape.
 * @example
 * let uuid = decode("01h455vb4pex5vsknk084sn02q" as Base32);
 * // "01890a5d-ac96-774b-bcce-b302099a8057"
 */
export function decode(base32: Base32): string {
	if (base32.length !== SUFFIX_LENGTH || !isSuffixAt(base32, 0)) throwSuffixError(base32);
	return decodeAt(base32, 0);
}

/**
 * The UUID the valid suffix of `text` starting at `start` encodes, written as lowercase
 * `8-4-4-4-12` hex. The caller has checked the suffix with {@link isSuffixAt}.
 */
export function decodeAt(text: string, start: number): string {
	let d = DIGIT;
	let c0 = d[text.charCodeAt(start)]!;
	let c1 = d[text.charCodeAt(start + 1)]!;
	let c2 = d[text.charCodeAt(start + 2)]!;
	let c3 = d[text.charCodeAt(start + 3)]!;
	let c4 = d[text.charCodeAt(start + 4)]!;
	let c5 = d[text.charCodeAt(start + 5)]!;
	let c6 = d[text.charCodeAt(start + 6)]!;
	let c7 = d[text.charCodeAt(start + 7)]!;
	let c8 = d[text.charCodeAt(start + 8)]!;
	let c9 = d[text.charCodeAt(start + 9)]!;
	let c10 = d[text.charCodeAt(start + 10)]!;
	let c11 = d[text.charCodeAt(start + 11)]!;
	let c12 = d[text.charCodeAt(start + 12)]!;
	let c13 = d[text.charCodeAt(start + 13)]!;
	let c14 = d[text.charCodeAt(start + 14)]!;
	let c15 = d[text.charCodeAt(start + 15)]!;
	let c16 = d[text.charCodeAt(start + 16)]!;
	let c17 = d[text.charCodeAt(start + 17)]!;
	let c18 = d[text.charCodeAt(start + 18)]!;
	let c19 = d[text.charCodeAt(start + 19)]!;
	let c20 = d[text.charCodeAt(start + 20)]!;
	let c21 = d[text.charCodeAt(start + 21)]!;
	let c22 = d[text.charCodeAt(start + 22)]!;
	let c23 = d[text.charCodeAt(start + 23)]!;
	let c24 = d[text.charCodeAt(start + 24)]!;
	let c25 = d[text.charCodeAt(start + 25)]!;

	let b0 = (c0 << 5) | c1;
	let b1 = (c2 << 3) | (c3 >> 2);
	let b2 = ((c3 & 3) << 6) | (c4 << 1) | (c5 >> 4);
	let b3 = ((c5 & 15) << 4) | (c6 >> 1);
	let b4 = ((c6 & 1) << 7) | (c7 << 2) | (c8 >> 3);
	let b5 = ((c8 & 7) << 5) | c9;
	let b6 = (c10 << 3) | (c11 >> 2);
	let b7 = ((c11 & 3) << 6) | (c12 << 1) | (c13 >> 4);
	let b8 = ((c13 & 15) << 4) | (c14 >> 1);
	let b9 = ((c14 & 1) << 7) | (c15 << 2) | (c16 >> 3);
	let b10 = ((c16 & 7) << 5) | c17;
	let b11 = (c18 << 3) | (c19 >> 2);
	let b12 = ((c19 & 3) << 6) | (c20 << 1) | (c21 >> 4);
	let b13 = ((c21 & 15) << 4) | (c22 >> 1);
	let b14 = ((c22 & 1) << 7) | (c23 << 2) | (c24 >> 3);
	let b15 = ((c24 & 7) << 5) | c25;
	let h = HEX_CODES;

	return String.fromCharCode(
		h[b0 >> 4]!,
		h[b0 & 15]!,
		h[b1 >> 4]!,
		h[b1 & 15]!,
		h[b2 >> 4]!,
		h[b2 & 15]!,
		h[b3 >> 4]!,
		h[b3 & 15]!,
		HYPHEN,
		h[b4 >> 4]!,
		h[b4 & 15]!,
		h[b5 >> 4]!,
		h[b5 & 15]!,
		HYPHEN,
		h[b6 >> 4]!,
		h[b6 & 15]!,
		h[b7 >> 4]!,
		h[b7 & 15]!,
		HYPHEN,
		h[b8 >> 4]!,
		h[b8 & 15]!,
		h[b9 >> 4]!,
		h[b9 & 15]!,
		HYPHEN,
		h[b10 >> 4]!,
		h[b10 & 15]!,
		h[b11 >> 4]!,
		h[b11 & 15]!,
		h[b12 >> 4]!,
		h[b12 & 15]!,
		h[b13 >> 4]!,
		h[b13 & 15]!,
		h[b14 >> 4]!,
		h[b14 & 15]!,
		h[b15 >> 4]!,
		h[b15 & 15]!,
	);
}

/**
 * Checks whether a value is a valid TypeID Base32 suffix.
 * @param value Value to validate.
 * @returns Whether the value is a valid Base32 suffix.
 * @example
 * isBase32("01arz3ndektsv4rrffq69g5fav");
 * // true
 */
export function isBase32(value: unknown): value is Base32 {
	return typeof value === "string" && value.length === SUFFIX_LENGTH && isSuffixAt(value, 0);
}
