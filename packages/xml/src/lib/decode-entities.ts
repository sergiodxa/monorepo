/**
 * Resolves the character references and named entities that appear inside text nodes
 * and attribute values, covering XML's predefines, numeric forms and the XHTML entity
 * sets, so a caller always receives text that is fully decoded.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Result } from "@sdxc/result";

import { failure, success } from "@sdxc/result";

import { HTML_ENTITIES } from "./html-entities.js";

const MAXIMUM_CODE_POINT = 0x10_ff_ff;
const FIRST_SURROGATE = 0xd8_00;
const LAST_SURROGATE = 0xdf_ff;

const AMPERSAND = 38;
const SEMICOLON = 59;
const LESS_THAN = 60;
const HASH = 35;

/** Whitespace past ASCII, which ends a reference as ASCII whitespace does. */
const WHITESPACE_PATTERN = /\s/;

/**
 * The five entities XML predefines, and so the complete set available to a
 * document that declares its own entities through a DTD.
 */
const PREDEFINED_ENTITIES: Record<string, string> = {
	lt: "<",
	gt: ">",
	amp: "&",
	quot: '"',
	apos: "'",
};

/**
 * Replaces every reference in one run of parsed character data.
 *
 * @param value - Raw text taken straight from the source, still encoded
 * @returns A Result with the decoded text, or the first reference that failed
 */
export function decodeEntities(value: string): Result<string, Error> {
	let decoded = decodeText(value);
	if (typeof decoded === "string") return success(decoded);
	return failure(decoded);
}

/**
 * Replaces every reference in one run of character data, answering the first
 * failure as the error itself so the parser's per-run path allocates nothing
 * beyond the text. A reference is an `&`, a run holding no `;`, `&`, `<` or
 * whitespace, and a `;`; an `&` that opens no such run stays literal text.
 *
 * @param value - Raw text taken straight from the source, still encoded
 * @returns The decoded text, or the error naming the first unresolvable reference
 */
export function decodeText(value: string): string | Error {
	let ampersand = value.indexOf("&");
	if (ampersand === -1) return value;

	let output = "";
	let cursor = 0;

	while (ampersand !== -1) {
		let end = ampersand + 1;
		let code = value.charCodeAt(end);
		while (end < value.length && !endsReference(code)) code = value.charCodeAt(++end);

		if (code !== SEMICOLON || end >= value.length) {
			ampersand = value.indexOf("&", end);
			continue;
		}

		let resolved = resolveReference(value.slice(ampersand + 1, end));
		if (typeof resolved !== "string") return resolved;

		output += value.slice(cursor, ampersand) + resolved;
		cursor = end + 1;
		ampersand = value.indexOf("&", cursor);
	}

	return output + value.slice(cursor);
}

/**
 * Reports whether a character ends the run after `&`: the `;` that completes a
 * reference, or a `&`, `<` or whitespace that leaves the `&` as text.
 */
function endsReference(code: number): boolean {
	if (code === SEMICOLON || code === AMPERSAND || code === LESS_THAN) return true;
	if (code === 32 || (code >= 9 && code <= 13)) return true;
	return code >= 128 && WHITESPACE_PATTERN.test(String.fromCharCode(code));
}

/**
 * Resolves the text between `&` and `;` into the character it stands for.
 *
 * The XHTML sets are consulted after the predefines and after numeric references, so
 * a document declaring none of them still decodes the prose feeds are written in. Only
 * a table's own keys count, so `&toString;` is as unknown as any other undeclared name.
 */
function resolveReference(reference: string): string | Error {
	if (Object.hasOwn(PREDEFINED_ENTITIES, reference)) {
		return PREDEFINED_ENTITIES[reference] as string;
	}

	if (reference.charCodeAt(0) === HASH) {
		let hexadecimal = reference.charCodeAt(1) === 120 || reference.charCodeAt(1) === 88;
		let digits = reference.slice(hexadecimal ? 2 : 1);
		if (!isDigits(digits, hexadecimal)) {
			return new Error(`entity not matching Reference production: &${reference};`);
		}
		return resolveCodePoint(reference, Number.parseInt(digits, hexadecimal ? 16 : 10));
	}

	if (Object.hasOwn(HTML_ENTITIES, reference)) return HTML_ENTITIES[reference] as string;

	return new Error(`entity not found:&${reference};`);
}

/**
 * Reports whether `digits` is a non-empty run of decimal or hexadecimal digits.
 */
function isDigits(digits: string, hexadecimal: boolean): boolean {
	if (digits.length === 0) return false;
	for (let index = 0; index < digits.length; index++) {
		let code = digits.charCodeAt(index);
		if (code >= 48 && code <= 57) continue;
		let lower = code | 0x20;
		if (hexadecimal && lower >= 97 && lower <= 102) continue;
		return false;
	}
	return true;
}

/**
 * Turns a numeric reference into its character, refusing the values that cannot
 * stand alone in a string: unpaired surrogates and anything past the last plane.
 */
function resolveCodePoint(reference: string, codePoint: number): string | Error {
	let outOfRange = codePoint === 0 || codePoint > MAXIMUM_CODE_POINT;
	let surrogate = codePoint >= FIRST_SURROGATE && codePoint <= LAST_SURROGATE;

	if (outOfRange || surrogate) {
		return new Error(`entity not matching Reference production: &${reference};`);
	}

	return String.fromCodePoint(codePoint);
}
