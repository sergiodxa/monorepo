/**
 * Pins what `parse` and `stringify` answer on inputs reaching every branch of the parser
 * and serializer: the canonical text a valid field round-trips to, and the message,
 * position or path of each failure, so a faster implementation answers exactly as before.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import { describe, expect, test } from "vitest";

import type { SF } from "./index.js";

import { Decimal, DisplayString, parse, stringify, Token } from "./index.js";

/** What a call answered: the text it wrote, or its failure's message and where it sits. */
type Outcome =
	| { ok: string }
	| { error: string; position: number }
	| { error: string; path: Array<string | number> };

/** A field value, its type, and what parsing it and writing the model back answers. */
type ParseRow = [text: string, type: SF.FieldType, outcome: Outcome];

/** A value to serialize, built per test, its type, and what `stringify` answers. */
type StringifyRow = [source: string, build: () => unknown, type: SF.FieldType, outcome: Outcome];

/**
 * @param value - The second element
 * @returns A two-element array whose first index is a hole, which writes as nothing
 */
function sparse(value: unknown): unknown[] {
	let list: unknown[] = [];
	list[1] = value;
	return list;
}

/** Parse inputs, valid and malformed. */
const PARSE_ROWS: ParseRow[] = [
	[
		"a, b,",
		"list",
		{ error: "Trailing `,` after the last List member at position 5", position: 5 },
	],
	["a b", "list", { error: "Expected `,` between List members at position 3", position: 3 }],
	["a,", "list", { error: "Trailing `,` after the last List member at position 2", position: 2 }],
	[
		"a;",
		"list",
		{ error: "Key must start with a lowercase letter or `*` at position 2", position: 2 },
	],
	[
		"a;A",
		"list",
		{ error: "Key must start with a lowercase letter or `*` at position 2", position: 2 },
	],
	["(a b", "list", { error: "Expected a space or `)` in Inner List at position 4", position: 4 }],
	["(a b)c", "list", { error: "Expected `,` between List members at position 6", position: 6 }],
	["(a,b)", "list", { error: "Expected a space or `)` in Inner List at position 2", position: 2 }],
	[
		"(a  b )  ;x=1",
		"list",
		{ error: "Expected `,` between List members at position 10", position: 10 },
	],
	['"\\', "item", { error: "String ends inside an escape at position 2", position: 2 }],
	['"a\\x"', "item", { error: "Invalid escape in String at position 4", position: 4 }],
	[
		'"a\tb"',
		"item",
		{ error: "String contains a character outside visible ASCII at position 3", position: 3 },
	],
	['"abc', "item", { error: 'String is missing its closing `"` at position 4', position: 4 }],
	['"a\\"b\\\\c"', "item", { ok: '"a\\"b\\\\c"' }],
	[
		"1234567890123456",
		"item",
		{ error: "Integer has more than 15 digits at position 16", position: 16 },
	],
	["-999999999999999", "item", { ok: "-999999999999999" }],
	["-", "item", { error: "Expected a digit at position 1", position: 1 }],
	["-a", "item", { error: "Expected a digit at position 1", position: 1 }],
	[
		"1234567890123.5",
		"item",
		{ error: "Decimal has more than 12 integer digits at position 13", position: 13 },
	],
	["123456789012.123", "item", { ok: "123456789012.123" }],
	[
		"123456789012.1234",
		"item",
		{ error: "Decimal has too many digits at position 17", position: 17 },
	],
	["1.", "item", { error: "Decimal ends with `.` at position 2", position: 2 }],
	[
		"1.2345",
		"item",
		{ error: "Decimal has more than 3 fractional digits at position 6", position: 6 },
	],
	[
		"1.2.3",
		"item",
		{ error: "Unexpected character after the field value at position 3", position: 3 },
	],
	["-0", "item", { ok: "0" }],
	["-0.0", "item", { ok: "0.0" }],
	["007", "item", { ok: "7" }],
	["?", "item", { error: "Boolean must be `?1` or `?0` at position 1", position: 1 }],
	["?2", "item", { error: "Boolean must be `?1` or `?0` at position 1", position: 1 }],
	["?1;a=?0", "item", { ok: "?1;a=?0" }],
	["@", "item", { error: "Expected a digit at position 1", position: 1 }],
	["@1.5", "item", { error: "Date must be an Integer at position 4", position: 4 }],
	["@-1659578233", "item", { ok: "@-1659578233" }],
	[
		"@999999999999999",
		"item",
		{ error: "Date is outside the supported range at position 16", position: 16 },
	],
	["%", "item", { error: 'Display String must start with `%"` at position 2', position: 2 }],
	['%"', "item", { error: 'Display String is missing its closing `"` at position 2', position: 2 }],
	["%a", "item", { error: 'Display String must start with `%"` at position 2', position: 2 }],
	[
		'%"%',
		"item",
		{ error: "Display String escape must be lowercase hex at position 3", position: 3 },
	],
	[
		'%"%A0"',
		"item",
		{ error: "Display String escape must be lowercase hex at position 3", position: 3 },
	],
	[
		'%"%g0"',
		"item",
		{ error: "Display String escape must be lowercase hex at position 3", position: 3 },
	],
	['%"%c3"', "item", { error: "Display String is not valid UTF-8 at position 6", position: 6 }],
	[
		'%"abc',
		"item",
		{ error: 'Display String is missing its closing `"` at position 5', position: 5 },
	],
	[
		'%"a\tb"',
		"item",
		{
			error: "Display String contains a character outside visible ASCII at position 4",
			position: 4,
		},
	],
	['%"%ef%bb%bfx"', "item", { ok: '%"%ef%bb%bfx"' }],
	[
		":abc",
		"item",
		{ error: "Byte Sequence is missing its closing `:` at position 1", position: 1 },
	],
	[":ab=c:", "item", { error: "Byte Sequence is not valid base64 at position 1", position: 1 }],
	[":a:", "item", { error: "Byte Sequence is not valid base64 at position 1", position: 1 }],
	[":a@:", "item", { error: "Byte Sequence is not base64 at position 1", position: 1 }],
	[":YQ:", "item", { ok: ":YQ==:" }],
	[":YR==:", "item", { ok: ":YQ==:" }],
	[":YQ=:", "item", { error: "Byte Sequence is not valid base64 at position 1", position: 1 }],
	[
		"é",
		"item",
		{ error: "Field value contains a character outside visible ASCII at position 0", position: 0 },
	],
	[
		"a\u0000",
		"item",
		{ error: "Field value contains a character outside visible ASCII at position 1", position: 1 },
	],
	["\t a", "list", { error: "Expected a bare item at position 0", position: 0 }],
	["a\t", "list", { ok: "a" }],
	["a,\t", "list", { error: "Trailing `,` after the last List member at position 3", position: 3 }],
	[",", "list", { error: "Expected a bare item at position 0", position: 0 }],
	["a,,b", "list", { error: "Expected a bare item at position 2", position: 2 }],
	["a, \tb", "list", { ok: "a, b" }],
	["", "list", { ok: "" }],
	["  ", "dictionary", { ok: "" }],
	["", "item", { error: "Expected a bare item at position 0", position: 0 }],
	["*", "item", { ok: "*" }],
	[
		"A=1",
		"dictionary",
		{ error: "Key must start with a lowercase letter or `*` at position 0", position: 0 },
	],
	["a=", "dictionary", { error: "Expected a bare item at position 2", position: 2 }],
	[
		"a=1,",
		"dictionary",
		{ error: "Trailing `,` after the last Dictionary member at position 4", position: 4 },
	],
	[
		"a=1 b=2",
		"dictionary",
		{ error: "Expected `,` between Dictionary members at position 5", position: 5 },
	],
	[
		"a=(1 2",
		"dictionary",
		{ error: "Expected a space or `)` in Inner List at position 6", position: 6 },
	],
	["a;b=", "dictionary", { error: "Expected a bare item at position 4", position: 4 }],
	["a;b=?", "dictionary", { error: "Boolean must be `?1` or `?0` at position 5", position: 5 }],
	[
		"a=1;b=1.2345",
		"dictionary",
		{ error: "Decimal has more than 3 fractional digits at position 12", position: 12 },
	],
	["[", "item", { error: "Expected a bare item at position 0", position: 0 }],
	["x;*=1;a-b.c_d*=2", "item", { ok: "x;*=1;a-b.c_d*=2" }],
	["a=1, b, a=?0;x", "dictionary", { ok: "a=?0;x, b" }],
	["text/html;q=0.5", "item", { ok: "text/html;q=0.5" }],
	[
		"a b",
		"item",
		{ error: "Unexpected character after the field value at position 2", position: 2 },
	],
];

/** Serializer inputs, valid and without a representation. */
const STRINGIFY_ROWS: StringifyRow[] = [
	["0.0025", () => 0.0025, "item", { ok: "0.002" }],
	["0.0035", () => 0.0035, "item", { ok: "0.004" }],
	["1.0005", () => 1.0005, "item", { ok: "1.0" }],
	["2.5e-4", () => 2.5e-4, "item", { ok: "0.0" }],
	["1e-7", () => 1e-7, "item", { ok: "0.0" }],
	["5e-7", () => 5e-7, "item", { ok: "0.0" }],
	[
		"999999999999.9995",
		() => 999999999999.9995,
		"item",
		{ error: "Decimal has more than 12 integer digits", path: [] },
	],
	["999999999999.5", () => 999999999999.5, "item", { ok: "999999999999.5" }],
	["123.4565", () => 123.4565, "item", { ok: "123.456" }],
	["-0.5", () => -0.5, "item", { ok: "-0.5" }],
	["-0", () => -0, "item", { ok: "0" }],
	["12.3", () => 12.3, "item", { ok: "12.3" }],
	["0.1 + 0.2", () => 0.1 + 0.2, "item", { ok: "0.3" }],
	["new Decimal(5)", () => new Decimal(5), "item", { ok: "5.0" }],
	["new Decimal(-0)", () => new Decimal(-0), "item", { ok: "0.0" }],
	["new Decimal(1e11 + 0.5)", () => new Decimal(1e11 + 0.5), "item", { ok: "100000000000.5" }],
	[
		"new Decimal(999999999999.9999)",
		() => new Decimal(999999999999.9999),
		"item",
		{ error: "Decimal has more than 12 integer digits", path: [] },
	],
	[
		"1e12 + 0.5",
		() => 1e12 + 0.5,
		"item",
		{ error: "Decimal has more than 12 integer digits", path: [] },
	],
	["NaN", () => NaN, "item", { error: "Decimal must be a finite number", path: [] }],
	["Infinity", () => Infinity, "item", { error: "Decimal must be a finite number", path: [] }],
	["1e15 - 1", () => 1e15 - 1, "item", { ok: "999999999999999" }],
	["-(1e15 - 1)", () => -(1e15 - 1), "item", { ok: "-999999999999999" }],
	["1e15", () => 1e15, "item", { error: "Integer is outside ±999,999,999,999,999", path: [] }],
	["'a\"b\\\\c'", () => 'a"b\\c', "item", { ok: '"a\\"b\\\\c"' }],
	["''", () => "", "item", { ok: '""' }],
	[
		"'é'",
		() => "é",
		"item",
		{ error: "String may only carry visible ASCII and space; use DisplayString", path: [] },
	],
	[
		"'\\x7f'",
		() => "\x7f",
		"item",
		{ error: "String may only carry visible ASCII and space; use DisplayString", path: [] },
	],
	["'~ ok'", () => "~ ok", "item", { ok: '"~ ok"' }],
	["new Token('a/b:c')", () => new Token("a/b:c"), "item", { ok: "a/b:c" }],
	[
		"new Token('1a')",
		() => new Token("1a"),
		"item",
		{ error: "Token breaks the token grammar", path: [] },
	],
	[
		"new Token('')",
		() => new Token(""),
		"item",
		{ error: "Token breaks the token grammar", path: [] },
	],
	[
		"new Token('a b')",
		() => new Token("a b"),
		"item",
		{ error: "Token breaks the token grammar", path: [] },
	],
	["new Token('*')", () => new Token("*"), "item", { ok: "*" }],
	["new DisplayString('')", () => new DisplayString(""), "item", { ok: '%""' }],
	[
		"new DisplayString('%\"\\x01\\x7f')",
		() => new DisplayString('%"\x01\x7f'),
		"item",
		{ ok: '%"%25%22%01%7f"' },
	],
	["new DisplayString('fü')", () => new DisplayString("fü"), "item", { ok: '%"f%c3%bc"' }],
	["new DisplayString('😀')", () => new DisplayString("😀"), "item", { ok: '%"%f0%9f%98%80"' }],
	[
		"new DisplayString('\\ud800')",
		() => new DisplayString("\ud800"),
		"item",
		{ error: "Display String has an unpaired surrogate", path: [] },
	],
	[
		"new DisplayString('a\\ud83d\\ude00b')",
		() => new DisplayString("a\ud83d\ude00b"),
		"item",
		{ ok: '%"a%f0%9f%98%80b"' },
	],
	[
		"new DisplayString('a%b\\udc00')",
		() => new DisplayString("a%b\udc00"),
		"item",
		{ error: "Display String has an unpaired surrogate", path: [] },
	],
	["new Date(1e12)", () => new Date(1e12), "item", { ok: "@1000000000" }],
	[
		"new Date(1500)",
		() => new Date(1500),
		"item",
		{ error: "Date must be whole seconds", path: [] },
	],
	["new Date(NaN)", () => new Date(NaN), "item", { error: "Date is invalid", path: [] }],
	["new Date(-1000)", () => new Date(-1000), "item", { ok: "@-1" }],
	["new Uint8Array([])", () => new Uint8Array([]), "item", { ok: "::" }],
	["new Uint8Array([255, 0, 1])", () => new Uint8Array([255, 0, 1]), "item", { ok: ":/wAB:" }],
	[
		"Uint8Array.from({ length: 64 }, (_, i) => i * 5)",
		() => Uint8Array.from({ length: 64 }, (_, i) => i * 5),
		"item",
		{
			ok: ":AAUKDxQZHiMoLTI3PEFGS1BVWl9kaW5zeH2Ch4yRlpugpaqvtLm+w8jN0tfc4ebr8PX6/wQJDhMYHSInLDE2Ow==:",
		},
	],
	["true", () => true, "item", { ok: "?1" }],
	["false", () => false, "item", { ok: "?0" }],
	[
		"null",
		() => null,
		"item",
		{ error: "Expected a bare item, an Item or an Inner List", path: [] },
	],
	["{}", () => ({}), "item", { error: "Expected a bare item, an Item or an Inner List", path: [] }],
	["{ value: 1 }", () => ({ value: 1 }), "item", { ok: "1" }],
	[
		"{ value: 1, params: 'x' }",
		() => ({ value: 1, params: "x" }),
		"item",
		{ error: "Parameters must be an object at params", path: ["params"] },
	],
	[
		"{ value: 1n }",
		() => ({ value: 1n }),
		"item",
		{ error: "Value is not a Structured Field bare item at value", path: ["value"] },
	],
	[
		"{ value: Symbol.for('a') }",
		() => ({ value: Symbol.for("a") }),
		"item",
		{ error: "Value is not a Structured Field bare item at value", path: ["value"] },
	],
	[
		"[1, { value: 'é', params: { a: 1 } }]",
		() => [1, { value: "é", params: { a: 1 } }],
		"list",
		{
			error: "String may only carry visible ASCII and space; use DisplayString at 1.value",
			path: [1, "value"],
		},
	],
	[
		"[{ items: [1, { value: 2, params: { B: 1 } }], params: { c: 'é' } }]",
		() => [{ items: [1, { value: 2, params: { B: 1 } }], params: { c: "é" } }],
		"list",
		{
			error:
				"Key must be lowercase letters, digits, `_-.*`, first a letter or `*` at 0.items.1.params.B",
			path: [0, "items", 1, "params", "B"],
		},
	],
	[
		"[{ items: 'x' }]",
		() => [{ items: "x" }],
		"list",
		{ error: "Inner List items must be an array at 0", path: [0] },
	],
	[
		"[{ nope: 1 }]",
		() => [{ nope: 1 }],
		"list",
		{ error: "Expected a bare item, an Item or an Inner List at 0", path: [0] },
	],
	["[, 1]", () => sparse(1), "list", { ok: ", 1" }],
	["[{ items: [, 1] }]", () => [{ items: sparse(1) }], "list", { ok: "( 1)" }],
	[
		"[undefined]",
		() => [undefined],
		"list",
		{ error: "Expected a bare item, an Item or an Inner List at 0", path: [0] },
	],
	["{}", () => ({}), "list", { error: "List must be an array", path: [] }],
	["[]", () => [], "list", { ok: "" }],
	[
		"[[1, 2]]",
		() => [[1, 2]],
		"list",
		{ error: "Expected a bare item, an Item or an Inner List at 0", path: [0] },
	],
	[
		"[{ items: [], params: { a: true, b: false } }]",
		() => [{ items: [], params: { a: true, b: false } }],
		"list",
		{ ok: "();a;b=?0" },
	],
	[
		"{ a: { value: true, params: { X: 1 } } }",
		() => ({ a: { value: true, params: { X: 1 } } }),
		"dictionary",
		{
			error: "Key must be lowercase letters, digits, `_-.*`, first a letter or `*` at a.params.X",
			path: ["a", "params", "X"],
		},
	],
	[
		"{ A: 1 }",
		() => ({ A: 1 }),
		"dictionary",
		{
			error: "Key must be lowercase letters, digits, `_-.*`, first a letter or `*` at A",
			path: ["A"],
		},
	],
	[
		"{ a: true, b: { value: true }, c: 1 }",
		() => ({ a: true, b: { value: true }, c: 1 }),
		"dictionary",
		{ ok: "a, b, c=1" },
	],
	["[]", () => [], "dictionary", { error: "Dictionary must be an object", path: [] }],
	["{}", () => ({}), "dictionary", { ok: "" }],
	[
		"{ a: { items: [1], params: { p: 1.5 } }, b: { value: 'x', params: { '': 1 } } }",
		() => ({ a: { items: [1], params: { p: 1.5 } }, b: { value: "x", params: { "": 1 } } }),
		"dictionary",
		{
			error: "Key must be lowercase letters, digits, `_-.*`, first a letter or `*` at b.params.",
			path: ["b", "params", ""],
		},
	],
	[
		"{ a: { value: new Uint8Array([1]), params: { q: new Token('t') } } }",
		() => ({ a: { value: new Uint8Array([1]), params: { q: new Token("t") } } }),
		"dictionary",
		{ ok: "a=:AQ==:;q=t" },
	],
];

/**
 * @param text - A field value
 * @param type - Its type
 * @returns The canonical text of its model, or the parse failure
 */
function parseOutcome(text: string, type: SF.FieldType): Outcome {
	let parsed = parse(text, type);
	if (parsed.status === "failure") {
		return { error: parsed.error.message, position: parsed.error.position };
	}
	let written = stringify(parsed.data as never, type);
	if (written.status === "failure")
		return { error: written.error.message, path: written.error.path };
	return { ok: written.data };
}

/**
 * @param value - A value to serialize
 * @param type - Its type
 * @returns The text, or the failure
 */
function stringifyOutcome(value: unknown, type: SF.FieldType): Outcome {
	let written = stringify(value as never, type);
	if (written.status === "failure")
		return { error: written.error.message, path: written.error.path };
	return { ok: written.data };
}

describe("parse", () => {
	test.each(PARSE_ROWS)("%j as %s", (text, type, outcome) => {
		expect(parseOutcome(text, type)).toEqual(outcome);
	});
});

describe("stringify", () => {
	test.each(STRINGIFY_ROWS)("%s as %s", (_source, build, type, outcome) => {
		expect(stringifyOutcome(build(), type)).toEqual(outcome);
	});
});
