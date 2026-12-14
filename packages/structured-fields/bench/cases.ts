/**
 * The cases `bun run bench --only structured-fields` times: parsing Lists, Dictionaries,
 * Items and Display Strings from real header values, serializing them back, and rejecting
 * malformed fields, with this package against structured-headers and structured-field-values.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { BenchCase, Suite } from "@sdxc/bench";

import { defineCase } from "@sdxc/bench";
import * as sfv from "structured-field-values";
import * as sh from "structured-headers";

import type { SF } from "../src/index.js";

import { parse, stringify } from "../src/index.js";

import {
	DICTIONARY_FIELDS,
	DISPLAY_STRING_FIELDS,
	ITEM_FIELDS,
	LIST_FIELDS,
	MALFORMED_FIELDS,
	normalizeField,
} from "./corpus.js";

/** Passes over a List or Dictionary corpus per timed call, so one call takes a few milliseconds. */
const TIMES = 250;

/** Passes over an Item corpus, whose fields are shorter. */
const ITEM_TIMES = 1_000;

/** What every timed call returns: the last pass's values, and what they were parsed as. */
interface Output {
	type: "list" | "dictionary" | "item" | "text" | "count";
	values: unknown[];
	check: number;
}

/** A field type paired with one library's parser for it. */
type Parser = (text: string) => unknown;

/**
 * Parses every field in the corpus `TIMES` times with one library.
 *
 * @param fields - The field values
 * @param type - What they parse as
 * @param parser - The library's parser
 * @returns The last pass's values
 */
function parseAll(fields: string[], type: Output["type"], parser: Parser): Output {
	let times = type === "item" ? ITEM_TIMES : TIMES;
	let values: unknown[] = [];
	for (let pass = 0; pass < times; pass++) {
		values = [];
		for (let field of fields) values.push(parser(field));
	}
	return { type, values, check: values.length };
}

/**
 * Serializes every value `TIMES` times with one library, reading each string once so its
 * flattening is paid inside the timed call.
 *
 * @param values - One library's parsed values
 * @param times - Passes over the values
 * @param serializer - The library's serializer
 * @returns The last pass's strings
 */
function serializeAll<Value>(
	values: Value[],
	times: number,
	serializer: (value: Value) => string,
): Output {
	let texts: string[] = [];
	let check = 0;
	for (let pass = 0; pass < times; pass++) {
		texts = [];
		for (let value of values) {
			let text = serializer(value);
			check += text.charCodeAt(0);
			texts.push(text);
		}
	}
	return { type: "text", values: texts, check };
}

/**
 * @param text - A field value
 * @param type - Its top-level type
 * @returns This package's model, throwing on a failure so a broken row shows a verdict
 */
function sdxcParse(text: string, type: SF.FieldType): unknown {
	let result = parse(text, type);
	if (result.status === "failure") throw result.error;
	return result.data;
}

/**
 * @param value - This package's model
 * @param type - Its top-level type
 * @returns The canonical text
 */
function sdxcStringify(value: unknown, type: SF.FieldType): string {
	let result = stringify(value as never, type);
	if (result.status === "failure") throw result.error;
	return result.data;
}

/** The three parsers of one field type, one per library. */
interface Parsers {
	type: SF.FieldType;
	sdxc: Parser;
	sh: Parser;
	sfv: Parser;
}

/** Each library's parser for each top-level type. */
const PARSERS: Record<SF.FieldType, Parsers> = {
	list: {
		type: "list",
		sdxc: (text) => sdxcParse(text, "list"),
		sh: (text) => sh.parseList(text),
		sfv: (text) => sfv.decodeList(text),
	},
	dictionary: {
		type: "dictionary",
		sdxc: (text) => sdxcParse(text, "dictionary"),
		sh: (text) => sh.parseDictionary(text),
		sfv: (text) => sfv.decodeDict(text),
	},
	item: {
		type: "item",
		sdxc: (text) => sdxcParse(text, "item"),
		sh: (text) => sh.parseItem(text),
		sfv: (text) => sfv.decodeItem(text),
	},
};

/**
 * Builds the case parsing one corpus with all three libraries.
 *
 * @param name - The row name
 * @param fields - The field values
 * @param parsers - The libraries' parsers for their type
 * @returns The case
 */
function parseCase(name: string, fields: string[], parsers: Parsers): BenchCase {
	return defineCase({
		name,
		input: () => fields,
		libraries: [
			{
				name: "@sdxc/structured-fields",
				run: (input) => parseAll(input, parsers.type, parsers.sdxc),
			},
			{
				name: "structured-headers",
				package: "structured-headers",
				run: (input) => parseAll(input, parsers.type, parsers.sh),
			},
			{
				name: "structured-field-values",
				package: "structured-field-values",
				run: (input) => parseAll(input, parsers.type, parsers.sfv),
			},
		],
	});
}

/** Each library's model of a corpus, built once outside the timed calls. */
interface Models {
	sdxc: unknown[];
	sh: unknown[];
	sfv: unknown[];
}

/**
 * Builds the case serializing one corpus, each library from the model its own parser built.
 *
 * @param name - The row name
 * @param fields - The field values
 * @param parsers - The libraries' parsers for their type
 * @param serializers - The rivals' serializers for that type
 * @returns The case
 */
function serializeCase(
	name: string,
	fields: string[],
	parsers: Parsers,
	serializers: { sh: (value: never) => string; sfv: (value: never) => string },
): BenchCase {
	let times = parsers.type === "item" ? ITEM_TIMES : TIMES;
	return defineCase<Models>({
		name,
		input: () => ({
			sdxc: fields.map((field) => parsers.sdxc(field)),
			sh: fields.map((field) => parsers.sh(field)),
			sfv: fields.map((field) => parsers.sfv(field)),
		}),
		libraries: [
			{
				name: "@sdxc/structured-fields",
				run: (input) =>
					serializeAll(input.sdxc, times, (value) => sdxcStringify(value, parsers.type)),
			},
			{
				name: "structured-headers",
				package: "structured-headers",
				run: (input) => serializeAll(input.sh as never[], times, serializers.sh),
			},
			{
				name: "structured-field-values",
				package: "structured-field-values",
				run: (input) => serializeAll(input.sfv as never[], times, serializers.sfv),
			},
		],
	});
}

/** Display Strings, which structured-field-values does not parse. */
const DISPLAY_STRING_CASE: BenchCase = defineCase({
	name: "parse Display String Items",
	input: () => DISPLAY_STRING_FIELDS,
	libraries: [
		{ name: "@sdxc/structured-fields", run: (input) => parseAll(input, "item", PARSERS.item.sdxc) },
		{
			name: "structured-headers",
			package: "structured-headers",
			run: (input) => parseAll(input, "item", PARSERS.item.sh),
		},
	],
});

/**
 * Counts the corpus's fields a parser rejects, by a failure result or a thrown error.
 *
 * @param reject - Whether one library rejects one field
 * @returns The count from the last pass
 */
function countRejected(reject: (field: (typeof MALFORMED_FIELDS)[number]) => boolean): Output {
	let count = 0;
	for (let pass = 0; pass < TIMES; pass++) {
		count = 0;
		for (let field of MALFORMED_FIELDS) if (reject(field)) count++;
	}
	return { type: "count", values: [count], check: count };
}

/**
 * @param parser - A rival's parser
 * @param text - The field
 * @returns Whether the parser threw
 */
function throws(parser: Parser, text: string): boolean {
	try {
		parser(text);
		return false;
	} catch {
		return true;
	}
}

/** Malformed fields every library rejects. */
const MALFORMED_CASE: BenchCase = defineCase({
	name: "reject malformed fields",
	input: () => MALFORMED_FIELDS,
	libraries: [
		{
			name: "@sdxc/structured-fields",
			run: () => countRejected((field) => parse(field.text, field.type).status === "failure"),
		},
		{
			name: "structured-headers",
			package: "structured-headers",
			run: () => countRejected((field) => throws(PARSERS[field.type].sh, field.text)),
		},
		{
			name: "structured-field-values",
			package: "structured-field-values",
			run: () => countRejected((field) => throws(PARSERS[field.type].sfv, field.text)),
		},
	],
});

/**
 * Compares two libraries' outputs: strings and counts as they are, parsed fields through
 * the neutral form in `corpus.ts`.
 *
 * @param output - A rival's output
 * @param reference - This package's output
 * @returns Why they differ, or `undefined`
 */
function verify(output: unknown, reference: unknown): string | undefined {
	let actual = output as Output;
	let expected = reference as Output;
	for (let index = 0; index < expected.values.length; index++) {
		let got = actual.values[index];
		let want = expected.values[index];
		if (expected.type === "text" || expected.type === "count") {
			if (got !== want) return `value ${index}: ${String(got)} instead of ${String(want)}`;
			continue;
		}
		let gotText = normalizeField(expected.type, got);
		let wantText = normalizeField(expected.type, want);
		if (gotText !== wantText) return `field ${index}: ${gotText} instead of ${wantText}`;
	}
	return undefined;
}

export const SUITE: Suite = {
	layout: "tables",
	verify,
	cases: [
		parseCase("parse List fields", LIST_FIELDS, PARSERS.list),
		parseCase("parse Dictionary fields", DICTIONARY_FIELDS, PARSERS.dictionary),
		parseCase("parse Item fields", ITEM_FIELDS, PARSERS.item),
		DISPLAY_STRING_CASE,
		serializeCase("serialize List fields", LIST_FIELDS, PARSERS.list, {
			sh: (value) => sh.serializeList(value),
			sfv: (value) => sfv.encodeList(value),
		}),
		serializeCase("serialize Dictionary fields", DICTIONARY_FIELDS, PARSERS.dictionary, {
			sh: (value) => sh.serializeDictionary(value),
			sfv: (value) => sfv.encodeDict(value),
		}),
		serializeCase("serialize Item fields", ITEM_FIELDS, PARSERS.item, {
			sh: (value) => sh.serializeItem(value),
			sfv: (value) => sfv.encodeItem(value),
		}),
		MALFORMED_CASE,
	],
};
