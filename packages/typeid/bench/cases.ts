/**
 * Every case the TypeID benchmarks time against typeid-js and uniku: generating prefixed ids,
 * parsing and rejecting request strings, converting to and from UUIDs, and sorting. `bun run
 * bench --only typeid` reads this list, so the README times exactly these calls.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { BenchCase, Suite } from "@sdxc/bench";
import type { UUID } from "@sdxc/uuid";

import { defineCase } from "@sdxc/bench";
import { generateUUID as generateV4 } from "@sdxc/uuid/v4";
import { generateUUID } from "@sdxc/uuid/v7";
import { TypeID as JetifyTypeID, typeid as jetifyTypeid } from "typeid-js";
import { typeid as unikuTypeid } from "uniku/typeid";

import { TypeID } from "../src/index.js";

/** Calls per timed sample, so a row of sub-microsecond calls reads in hundredths of a millisecond. */
const TIMES = 10_000;

/** The prefix every id in the suite carries, and every parser is asked to enforce. */
const PREFIX = "user";

/** The shape of a generated id: the prefix, then a suffix whose first character stays within 128 bits. */
const GENERATED = /^user_[0-7][0-9a-hjkmnp-tv-z]{25}$/;

/** Flattens generated strings, so a library reads the flat strings a request or database hands it. */
function flat(values: string[]): string[] {
	return JSON.parse(JSON.stringify(values)) as string[];
}

/** {@link TIMES} UUIDs, half v7 and half v4, the values a database column holds. */
function uuids(): string[] {
	return flat(
		Array.from({ length: TIMES }, (_, index) => (index % 2 ? generateUUID() : generateV4())),
	);
}

/** {@link TIMES} well-formed `user_` TypeIDs, the ids a server receives in paths and bodies. */
function wellFormed(): string[] {
	return flat(uuids().map((uuid) => TypeID.fromUUID(PREFIX, uuid as UUID).toString()));
}

/**
 * {@link TIMES} strings every library refuses: a short suffix, a character outside the
 * alphabet at the end, a first character past `7`, an uppercase suffix and an invalid prefix.
 * All but the first keep a 26-character suffix, so a length check alone rejects none of them.
 */
function malformed(): string[] {
	return flat(
		wellFormed().map((id, index) => {
			let suffix = id.slice(5);
			switch (index % 5) {
				case 0:
					return `${PREFIX}_${suffix.slice(1)}`;
				case 1:
					return `${PREFIX}_${suffix.slice(0, 25)}i`;
				case 2:
					return `${PREFIX}_8${suffix.slice(1)}`;
				case 3:
					return `${PREFIX}_${suffix.toUpperCase()}`;
				default:
					return `User_${suffix}`;
			}
		}),
	);
}

/** {@link TIMES} ids in random order, generated a few milliseconds apart so their order matters. */
function shuffled(): string[] {
	let ids = wellFormed();
	for (let index = ids.length - 1; index > 0; index--) {
		let other = Math.floor(Math.random() * (index + 1));
		[ids[index], ids[other]] = [ids[other]!, ids[index]!];
	}
	return ids;
}

/**
 * Where the timed calls leave a character of every string they produce. Reading one character
 * makes each library hand over a finished string, as writing it to a response or a database
 * does, so a string built as a rope pays for joining its pieces inside the row that built it.
 */
const SINK = { code: 0 };

/** Calls `generate` {@link TIMES} times, reading each id once and answering the last. */
function repeat(generate: () => string) {
	return () => {
		let last = "";
		let code = 0;
		for (let index = 0; index < TIMES; index++) {
			last = generate();
			code += last.charCodeAt(last.length - 1);
		}
		SINK.code = code;
		return last;
	};
}

/** Maps every string in `values` through `convert`, reading each result once and answering the last. */
function each(convert: (value: string) => string) {
	return (values: string[]) => {
		let last = "";
		let code = 0;
		for (let value of values) {
			last = convert(value);
			code += last.charCodeAt(last.length - 1);
		}
		SINK.code = code;
		return last;
	};
}

/** Checks every string in `values`, answering how many passed so every library agrees. */
function count(check: (value: string) => boolean) {
	return (values: string[]) => {
		let passed = 0;
		for (let value of values) if (check(value)) passed++;
		return passed;
	};
}

/** Whether typeid-js parses `value` with the expected prefix; it offers no check that answers a boolean. */
function jetifyIsValid(value: string) {
	try {
		JetifyTypeID.fromString(value, PREFIX);
		return true;
	} catch {
		return false;
	}
}

/** Whether uniku accepts `value` and it carries the expected prefix, which uniku leaves to the caller. */
function unikuIsValid(value: string) {
	return unikuTypeid.isValid(value) && value.startsWith(`${PREFIX}_`);
}

/** Generating {@link TIMES} UUIDv7-backed `user_` TypeID strings with each library. */
const GENERATE_CASE: BenchCase = defineCase({
	name: "generate 10,000",
	input: () => TIMES,
	libraries: [
		{
			name: "@sdxc/typeid",
			run: repeat(() => TypeID.fromUUID(PREFIX, generateUUID()).toString()),
		},
		{
			name: "typeid-js",
			package: "typeid-js",
			run: repeat(() => jetifyTypeid(PREFIX).toString()),
		},
		{ name: "uniku", package: "uniku", run: repeat(() => unikuTypeid(PREFIX)) },
	],
});

/** Parsing {@link TIMES} well-formed ids, enforcing the `user` prefix. */
const PARSE_CASE: BenchCase = defineCase({
	name: "parse 10,000",
	input: wellFormed,
	libraries: [
		{ name: "@sdxc/typeid", run: each((value) => TypeID.fromString(value, PREFIX).suffix) },
		{
			name: "typeid-js",
			package: "typeid-js",
			run: each((value) => JetifyTypeID.fromString(value, PREFIX).getSuffix()),
		},
		{
			name: "uniku",
			package: "uniku",
			run: each((value) => {
				if (!value.startsWith(`${PREFIX}_`)) throw new Error("prefix mismatch");
				return unikuTypeid.suffix(value);
			}),
		},
	],
});

/** Answering whether `values` are `user` TypeIDs, without catching. */
function validateCase(name: string, values: () => string[]): BenchCase {
	return defineCase({
		name,
		input: values,
		libraries: [
			{ name: "@sdxc/typeid", run: count((value) => TypeID.isValid(value, PREFIX)) },
			{ name: "typeid-js", package: "typeid-js", run: count(jetifyIsValid) },
			{ name: "uniku", package: "uniku", run: count(unikuIsValid) },
		],
	});
}

/** Reading the UUID {@link TIMES} `user` ids stand for, as a handler does before a query. */
const TO_UUID_CASE: BenchCase = defineCase({
	name: "TypeID to UUID 10,000",
	input: wellFormed,
	libraries: [
		{ name: "@sdxc/typeid", run: each((value) => TypeID.fromString(value, PREFIX).toUUID()) },
		{
			name: "typeid-js",
			package: "typeid-js",
			run: each((value) => JetifyTypeID.fromString(value, PREFIX).toUUID()),
		},
		{
			name: "uniku",
			package: "uniku",
			run: each((value) => {
				if (!value.startsWith(`${PREFIX}_`)) throw new Error("prefix mismatch");
				return unikuTypeid.toUuid(value);
			}),
		},
	],
});

/** Writing {@link TIMES} stored UUIDs as `user` TypeID strings, as a serializer does. */
const FROM_UUID_CASE: BenchCase = defineCase({
	name: "UUID to TypeID 10,000",
	input: uuids,
	libraries: [
		{
			name: "@sdxc/typeid",
			run: each((uuid) => TypeID.fromUUID(PREFIX, uuid as UUID).toString()),
		},
		{
			name: "typeid-js",
			package: "typeid-js",
			run: each((uuid) => JetifyTypeID.fromUUID(PREFIX, uuid).toString()),
		},
		{ name: "uniku", package: "uniku", run: each((uuid) => unikuTypeid.fromUuid(PREFIX, uuid)) },
	],
});

/**
 * Parsed values for each library, built on a sample's first call and reused after, so the
 * sort case times ordering alone.
 */
const PARSED = new WeakMap<string[], unknown[]>();

/** Sorts {@link TIMES} values each library parsed from `ids`, comparing their string forms. */
function sortBy<value>(parse: (id: string) => value, text: (value: value) => string) {
	return (ids: string[]) => {
		let parsed = PARSED.get(ids) as value[] | undefined;
		if (!parsed) {
			parsed = ids.map(parse);
			PARSED.set(ids, parsed);
		}
		let sorted = parsed.slice().sort((left, right) => {
			let a = text(left);
			let b = text(right);
			if (a === b) return 0;
			return a < b ? -1 : 1;
		});
		return sorted.map(text).join(",");
	};
}

/**
 * Ordering {@link TIMES} parsed ids by their string form, as a listing pages through them. uniku
 * keeps ids as plain strings, so its row would time `Array.prototype.sort` alone and is left out.
 */
const SORT_CASE: BenchCase = defineCase({
	name: "sort 10,000",
	input: shuffled,
	libraries: [
		{
			name: "@sdxc/typeid",
			run: sortBy(
				(id) => TypeID.fromString(id, PREFIX),
				(value) => value.toString(),
			),
		},
		{
			name: "typeid-js",
			package: "typeid-js",
			run: sortBy(
				(id) => JetifyTypeID.fromString(id, PREFIX),
				(value) => value.toString(),
			),
		},
	],
});

/** Generation, parsing, validation, conversion and sorting, one table per runtime. */
export const SUITE: Suite = {
	layout: "tables",
	cases: [
		GENERATE_CASE,
		PARSE_CASE,
		validateCase("validate 10,000", wellFormed),
		validateCase("reject 10,000 malformed", malformed),
		TO_UUID_CASE,
		FROM_UUID_CASE,
		SORT_CASE,
	],
	verify(output, reference) {
		if (typeof reference === "string" && GENERATED.test(reference)) {
			return typeof output === "string" && GENERATED.test(output)
				? undefined
				: `generated ${String(output)}`;
		}
		return output === reference ? undefined : `answered ${String(output).slice(0, 60)}`;
	},
};
