/**
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import {
	assertUUID,
	getVersion,
	InvalidUUIDFormatError,
	InvalidUUIDLengthError,
	InvalidUUIDTypeError,
	isUUID,
} from "./index.js";

describe(isUUID.name, () => {
	test("returns true for valid UUIDs", () => {
		let value = "550e8400-e29b-41d4-a716-446655440000";

		expect(isUUID(value)).toBe(true);
	});

	test("returns false for invalid UUIDs", () => {
		let value = "not-a-uuid";

		expect(isUUID(value)).toBe(false);
	});
});

describe("the canonical form", () => {
	/** The pattern the validators have always matched, kept as the reference they must agree with. */
	const CANONICAL = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

	/** A valid UUID with every character position replaced by each character in `alphabet`. */
	function mutations(alphabet: string): string[] {
		let base = "0123abcd-ef45-6789-abcd-ef0123456789";
		let values: string[] = [];
		for (let index = 0; index < base.length; index++) {
			for (let character of alphabet) {
				values.push(base.slice(0, index) + character + base.slice(index + 1));
			}
		}
		return values;
	}

	test("accepts and refuses exactly what the canonical pattern does at every position", () => {
		for (let value of mutations("0123456789abcdefgABCDEFG-_ \n\u00e9\u0660\uff10")) {
			expect(isUUID(value), value).toBe(CANONICAL.test(value));
		}
	});

	test("accepts any version, the nil UUID and the max UUID", () => {
		expect(isUUID("00000000-0000-0000-0000-000000000000")).toBe(true);
		expect(isUUID("ffffffff-ffff-ffff-ffff-ffffffffffff")).toBe(true);
		expect(isUUID("550e8400-e29b-f1d4-0716-446655440000")).toBe(true);
	});

	test("refuses uppercase, braces, a trailing newline and the unhyphenated form", () => {
		expect(isUUID("550E8400-E29B-41D4-A716-446655440000")).toBe(false);
		expect(isUUID("{50e8400-e29b-41d4-a716-44665544000}")).toBe(false);
		expect(isUUID("550e8400-e29b-41d4-a716-44665544000\n")).toBe(false);
		expect(isUUID("550e8400e29b41d4a716446655440000")).toBe(false);
	});

	test("answers false for a non-string", () => {
		expect(isUUID(null as never)).toBe(false);
		expect(isUUID(42 as never)).toBe(false);
		expect(isUUID(undefined as never)).toBe(false);
	});

	test("asserts exactly what it accepts", () => {
		for (let value of mutations("0af-gA ")) {
			let accepted = isUUID(value);
			if (accepted) expect(() => assertUUID(value)).not.toThrow();
			else expect(() => assertUUID(value)).toThrow(InvalidUUIDFormatError);
		}
	});
});

describe(assertUUID.name, () => {
	test("does not throw for valid UUIDs", () => {
		let value = "550e8400-e29b-41d4-a716-446655440000";

		expect(() => assertUUID(value)).not.toThrow();
	});

	test("throws a length error for short UUIDs", () => {
		let value = "not-a-uuid";

		expect(() => assertUUID(value)).toThrow(InvalidUUIDLengthError);
		expect(() => assertUUID(value)).toThrow("Invalid UUID length: 10");
	});

	test("throws a format error for malformed UUID strings", () => {
		let value = "550e8400_e29b_41d4_a716_446655440000";

		expect(() => assertUUID(value)).toThrow(InvalidUUIDFormatError);
		expect(() => assertUUID(value)).toThrow(`Invalid UUID format: ${value}`);
	});

	test("throws a type error for non-string values", () => {
		expect(() => assertUUID(null as never)).toThrow(InvalidUUIDTypeError);
		expect(() => assertUUID(null as never)).toThrow("Expected a string, got object");
	});
});

describe(getVersion.name, () => {
	test("reads the version digit", () => {
		let v4 = "550e8400-e29b-41d4-a716-446655440000";
		let v7 = "019a6f3e-5c21-7a4b-9d3e-8f1a2b3c4d5e";
		assertUUID(v4);
		assertUUID(v7);

		expect(getVersion(v4)).toBe(4);
		expect(getVersion(v7)).toBe(7);
	});
});
