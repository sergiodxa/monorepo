/**
 * Pins what `canonicalize` writes and refuses across a seeded corpus of values mixing every
 * escape, surrogate, number spelling, member name and container shape, so a faster serializer
 * must answer byte for byte as the reference did, error pointers and messages included.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import { createHash } from "node:crypto";

import { isFailure, unwrap } from "@sdxc/result";
import { describe, expect, test } from "vitest";

import { canonicalize } from "./canonicalize.js";

/** Characters a corpus string draws from: every control and escape, non-ASCII, pairs and lone halves. */
const CHARACTERS: string[] = [
	...Array.from({ length: 128 }, (_, code) => String.fromCharCode(code)),
	"é",
	"€",
	" ",
	" ",
	"﻿",
	"￿",
	"李",
	"😀",
	"😀",
	"\uD800",
	"\uDFFF",
];

/** Member names a corpus object draws from, including array-index names that objects reorder. */
const NAMES: string[] = [
	"",
	"a",
	"b",
	"A",
	"aa",
	"ab",
	"0",
	"1",
	"2",
	"10",
	"-1",
	"01",
	"4294967295",
	"a/b",
	"~0",
	"é",
	"€",
	"😀",
	"דּ",
	"\u0000",
	'"',
	"\\",
	"toJSON",
	"__proto__x",
	"constructor",
];

/** Numbers a corpus draws from: every spelling boundary of ECMAScript's Number::toString. */
const NUMBERS: number[] = [
	0,
	-0,
	1,
	-1,
	0.1,
	1.5,
	-2.25,
	1e21,
	1e-7,
	1e-6,
	123456789012345680000,
	2 ** 53 + 1,
	5e-324,
	Number.MAX_VALUE,
	-Number.MIN_VALUE,
	333333333.3333333,
	2 ** 31,
	-(2 ** 31) - 1,
	2 ** 53,
	0.000001234,
];

/** A seeded generator, so every run pins the same corpus. */
function random(seed: number): () => number {
	let state = seed;
	return () => {
		state = (state + 0x6d2b79f5) | 0;
		let mixed = Math.imul(state ^ (state >>> 15), 1 | state);
		mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)) ^ mixed;
		return ((mixed ^ (mixed >>> 14)) >>> 0) / 4_294_967_296;
	};
}

/** One element of `list`, chosen by `next`. */
function pick<item>(next: () => number, list: item[]): item {
	return list[Math.floor(next() * list.length)]!;
}

/** A string of up to 12 corpus characters; one in 40 holds a lone surrogate. */
function corpusString(next: () => number): string {
	let length = Math.floor(next() * 12);
	let text = "";
	for (let index = 0; index < length; index++) {
		let character = pick(next, CHARACTERS);
		let lone = character === "\uD800" || character === "\uDFFF";
		text += lone && next() >= 0.1 ? "x" : character;
	}
	return text;
}

/** A value up to `depth` containers deep; about one in 60 leaves is something JCS refuses. */
function corpusValue(next: () => number, depth: number): unknown {
	let roll = next();
	if (depth > 0 && roll < 0.2) {
		let length = Math.floor(next() * 5);
		let array = Array.from({ length }, () => corpusValue(next, depth - 1));
		if (next() < 0.01) array.length += 1;
		return array;
	}
	if (depth > 0 && roll < 0.45) {
		let record: Record<string, unknown> = next() < 0.05 ? Object.create(null) : {};
		let size = Math.floor(next() * 7);
		for (let index = 0; index < size; index++) {
			let name = next() < 0.3 ? corpusString(next) : pick(next, NAMES);
			record[name] = corpusValue(next, depth - 1);
		}
		return record;
	}
	if (roll < 0.47) {
		return pick(next, [NaN, Infinity, -Infinity, undefined, 1n, () => 1, new Date(0), new Map()]);
	}
	if (roll < 0.6) return pick(next, [null, true, false]);
	if (roll < 0.8)
		return next() < 0.5 ? pick(next, NUMBERS) : (next() - 0.5) * 10 ** Math.floor(next() * 40 - 20);
	return corpusString(next);
}

/** What `canonicalize` answered for `value`: the text, or the refusal's pointer and message. */
function outcome(value: unknown): string {
	let result = canonicalize(value);
	if (isFailure(result))
		return `error ${JSON.stringify(result.error.pointer)} ${result.error.message}`;
	return `ok ${result.data}`;
}

/** The SHA-256 of every outcome over `count` corpus values from `seed`, one per line. */
function corpusDigest(seed: number, count: number, depth: number): string {
	let next = random(seed);
	let hash = createHash("sha256");
	for (let index = 0; index < count; index++) hash.update(`${outcome(corpusValue(next, depth))}\n`);
	return hash.digest("hex");
}

describe("canonicalize behavior", () => {
	test("answers a shallow corpus as the reference did", () => {
		expect(corpusDigest(1, 20_000, 2)).toBe(
			"f21c653838f1b2221d7ecb7e8277c9a21ce15a7a0e961bae4c9ff8f31ecea175",
		);
	});

	test("answers a deep corpus as the reference did", () => {
		expect(corpusDigest(2, 3_000, 6)).toBe(
			"953350e87ea8bee681584295e73fb27a2d4befa23d257487d8aadf31d90d62c2",
		);
	});

	test("counts how many corpus values it refuses", () => {
		let next = random(1);
		let refused = 0;
		for (let index = 0; index < 20_000; index++) {
			if (isFailure(canonicalize(corpusValue(next, 2)))) refused++;
		}
		expect(refused).toBe(5119);
	});

	test("orders array-index member names as strings", () => {
		expect(unwrap(canonicalize({ 10: "a", 2: "b", 1: "c", "01": "d", "-1": "e" }))).toBe(
			'{"-1":"e","01":"d","1":"c","10":"a","2":"b"}',
		);
	});

	test("writes an own toJSON member and refuses one that is a function", () => {
		expect(unwrap(canonicalize({ toJSON: "x", a: 1 }))).toBe('{"a":1,"toJSON":"x"}');
		let result = canonicalize({ b: { toJSON: () => 1 } });
		expect(isFailure(result) && result.error.pointer).toBe("/b/toJSON");
	});

	test("points at the first refused value in member order, escaping the pointer", () => {
		let result = canonicalize({ z: NaN, "a/b": [1, { "~": undefined }] });
		expect(isFailure(result) && result.error.message).toBe(
			"/a~1b/1/~0: A undefined is not a JSON value.",
		);
	});

	test("points at a cycle where it first repeats, however deep it starts", () => {
		let root: Record<string, unknown> = {};
		let node = root;
		for (let level = 0; level < 1_500; level++) {
			let child: Record<string, unknown> = {};
			node.n = child;
			node = child;
		}
		node.back = root;
		let result = canonicalize(root);
		expect(isFailure(result) && result.error.pointer).toBe(`${"/n".repeat(1_500)}/back`);
	});

	test("keeps objects apart that share their first member name", () => {
		let value = [
			{ id: 1, b: 2 },
			{ id: 1, a: 2 },
			{ id: 1, b: 2, a: 3 },
			{ id: 1, b: 2 },
		];
		expect(unwrap(canonicalize(value))).toBe(
			'[{"b":2,"id":1},{"a":2,"id":1},{"a":3,"b":2,"id":1},{"b":2,"id":1}]',
		);
	});

	test("writes thousands of distinct member names", () => {
		let value = Array.from({ length: 3_000 }, (_, index) => ({ [`k${index}`]: index, a: 0 }));
		let expected = value.map((_, index) => `{"a":0,"k${index}":${index}}`).join(",");
		expect(unwrap(canonicalize(value))).toBe(`[${expected}]`);
	});

	test("writes a number array element by element, leaving its toJSON uncalled", () => {
		let value = Object.assign([1, 2.5], { toJSON: () => "x" });
		expect(unwrap(canonicalize(value))).toBe("[1,2.5]");
	});

	test("writes a document 2,000 levels deep", () => {
		let value: unknown = 1;
		for (let level = 0; level < 2_000; level++) value = level % 2 ? [value] : { v: value };
		expect(unwrap(canonicalize(value))).toBe(`${'[{"v":'.repeat(1_000)}1${"}]".repeat(1_000)}`);
	});
});
