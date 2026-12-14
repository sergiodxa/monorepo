/**
 * The branded `UUID` type and the checks that narrow a string to it: one canonical lowercase
 * `8-4-4-4-12` spelling of any version, validated once where a value enters so everything past
 * that point can ask for a `UUID` instead of re-checking a `string`.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import {
	InvalidUUIDFormatError,
	InvalidUUIDLengthError,
	InvalidUUIDTypeError,
} from "./lib/errors.js";

import type { UUID as BaseUUID } from "node:crypto";

export type UUID = BaseUUID & { __brand: "UUID" };

/**
 * Lowercase hex digits by character code, so a validator reads one table entry a character.
 * A code past the table reads `undefined`, which fails the check like any other non-digit.
 */
const HEX_DIGIT = Uint8Array.from({ length: 128 }, (_, code) =>
	(code >= 48 && code <= 57) || (code >= 97 && code <= 102) ? 1 : 0,
);

/**
 * Whether a 36-character string is lowercase hex shaped `8-4-4-4-12`. The hyphens are checked
 * first, so a misplaced one is refused before any digit is read; a loop a group keeps every
 * read at a fixed offset, which both V8 and JavaScriptCore compile to their fastest form.
 */
function isCanonical(value: string): boolean {
	if (
		value.charCodeAt(8) !== 45 ||
		value.charCodeAt(13) !== 45 ||
		value.charCodeAt(18) !== 45 ||
		value.charCodeAt(23) !== 45
	) {
		return false;
	}
	for (let index = 0; index < 8; index++)
		if (HEX_DIGIT[value.charCodeAt(index)] !== 1) return false;
	for (let index = 9; index < 13; index++)
		if (HEX_DIGIT[value.charCodeAt(index)] !== 1) return false;
	for (let index = 14; index < 18; index++)
		if (HEX_DIGIT[value.charCodeAt(index)] !== 1) return false;
	for (let index = 19; index < 23; index++)
		if (HEX_DIGIT[value.charCodeAt(index)] !== 1) return false;
	for (let index = 24; index < 36; index++)
		if (HEX_DIGIT[value.charCodeAt(index)] !== 1) return false;
	return true;
}

/**
 * Whether `value` is a lowercase `8-4-4-4-12` hex string, narrowing it to {@link UUID}. It
 * accepts exactly what {@link assertUUID} accepts and answers `false` for a non-string.
 *
 * @example
 * if (isUUID(value)) loadAccount(value);
 */
export function isUUID(value: string): value is UUID {
	return typeof value === "string" && value.length === 36 && isCanonical(value);
}

/**
 * Narrows `value` to {@link UUID}, or throws the error naming what is wrong with it: its type,
 * its length, or the shape of its 36 characters.
 *
 * @throws {InvalidUUIDTypeError} For a non-string.
 * @throws {InvalidUUIDLengthError} For a string that is not 36 characters long.
 * @throws {InvalidUUIDFormatError} For 36 characters that are not lowercase `8-4-4-4-12` hex.
 * @example
 * assertUUID(params.id);
 */
export function assertUUID(value: string): asserts value is UUID {
	if (typeof value !== "string") throw new InvalidUUIDTypeError(typeof value);
	if (value.length !== 36) throw new InvalidUUIDLengthError(value.length);
	if (!isCanonical(value)) throw new InvalidUUIDFormatError(value);
}

/**
 * The version a UUID declares in its 13th hex digit, so a caller can tell a time-ordered v7
 * from a random v4 before reading any version-specific field.
 *
 * @param id - A validated UUID
 * @returns The version number, 0 to 15.
 * @example
 * getVersion(generateUUID()); // 7, from "@sdxc/uuid/v7"
 */
export function getVersion(id: UUID): number {
	return Number.parseInt(id[14]!, 16);
}

export { InvalidUUIDFormatError, InvalidUUIDLengthError, InvalidUUIDTypeError };
