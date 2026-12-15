/**
 * Pins what `decode`, `decodeFirst` and `encode` answer over a generated corpus — every one and
 * two byte input, UTF-8 edge sequences, mutations and truncations of real documents, and values
 * of every type — as digests, so a faster implementation must answer exactly as this one does.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import { createHash } from "node:crypto";

import { isFailure } from "@sdxc/result";
import { describe, expect, test } from "vitest";

import type { CBORValue, DecodeOptions } from "./index.js";

import { decode, decodeFirst, encode, Simple, Tagged } from "./index.js";

/** The option sets every decode input runs under. */
const OPTIONS: DecodeOptions[] = [{}, { deterministic: true }, { maxDepth: 2, maxItems: 5 }];

/** Bytes that start, continue or break UTF-8 sequences, for text string payloads. */
const UTF8_EDGES = [
	0x00, 0x41, 0x7f, 0x80, 0x8f, 0x90, 0x9f, 0xa0, 0xbf, 0xc0, 0xc1, 0xc2, 0xdf, 0xe0, 0xed, 0xef,
	0xf0, 0xf4, 0xf5, 0xff,
];

/** A seeded generator, so every run builds the same corpus. */
function random(seed: number): () => number {
	let state = seed;
	return () => {
		state = (state + 0x6d2b79f5) | 0;
		let mixed = Math.imul(state ^ (state >>> 15), 1 | state);
		mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)) ^ mixed;
		return ((mixed ^ (mixed >>> 14)) >>> 0) / 4_294_967_296;
	};
}

/** A string naming `value` exactly: its type, -0, NaN, key order and tag classes included. */
function describeValue(value: unknown): string {
	if (typeof value === "number") return Object.is(value, -0) ? "n:-0" : `n:${value}`;
	if (typeof value === "bigint") return `b:${value}`;
	if (typeof value === "string") return `s:${JSON.stringify(value)}`;
	if (value instanceof Uint8Array) return `h:${Buffer.from(value).toString("hex")}`;
	if (Array.isArray(value)) return `[${value.map(describeValue).join(",")}]`;
	if (value instanceof Map) {
		return `{${[...value].map(([key, item]) => `${describeValue(key)}=${describeValue(item)}`).join(",")}}`;
	}
	if (value instanceof Tagged) return `t${String(value.tag)}(${describeValue(value.value)})`;
	if (value instanceof Simple) return `simple(${value.value})`;
	return String(value);
}

/** Every outcome of decoding `input` under each option set, one line each. */
function decodeOutcomes(input: Uint8Array): string {
	let lines: string[] = [];
	for (let options of OPTIONS) {
		let whole = decode(input, options);
		lines.push(
			isFailure(whole)
				? `E ${whole.error.code} ${whole.error.offset} ${whole.error.message}`
				: describeValue(whole.data),
		);
		let first = decodeFirst(input, options);
		lines.push(
			isFailure(first)
				? `E ${first.error.code}`
				: `${first.data.length} ${describeValue(first.data.value)}`,
		);
	}
	return lines.join("\n");
}

/** The outcome of encoding `value`, and of decoding what it wrote. */
function encodeOutcome(value: unknown): string {
	let result = encode(value as CBORValue);
	if (isFailure(result)) return `E ${result.error.code} ${result.error.message}`;
	let hex = Buffer.from(result.data).toString("hex");
	let back = decode(result.data, { deterministic: true });
	return `${hex} ${isFailure(back) ? back.error.code : describeValue(back.data)}`;
}

/** The SHA-256 of every outcome, so one line pins a whole corpus. */
function digest(lines: Iterable<string>): string {
	let hash = createHash("sha256");
	for (let line of lines) hash.update(line).update("\n");
	return hash.digest("hex");
}

/** Values of every type and edge this package encodes, or refuses to. */
function values(): unknown[] {
	let next = random(11);
	let list: unknown[] = [
		undefined,
		null,
		true,
		false,
		0,
		-0,
		Number.NaN,
		Number.POSITIVE_INFINITY,
		Number.NEGATIVE_INFINITY,
		Number.MAX_SAFE_INTEGER,
		-Number.MAX_SAFE_INTEGER,
		2 ** 53,
		-(2 ** 53),
		2 ** 64,
		1e300,
		5e-324,
		2 ** -24,
		2 ** -25,
		65504,
		65505,
		1.5,
		0.1,
		3.4028234663852886e38,
		0n,
		-1n,
		2n ** 64n - 1n,
		2n ** 64n,
		-(2n ** 64n),
		-(2n ** 64n) - 1n,
		2n ** 200n,
		"",
		"a",
		"ü",
		"水",
		"😀",
		"\uD800",
		"a\uDC00",
		"😀\uD83D",
		"x".repeat(23),
		"x".repeat(24),
		"é".repeat(200),
		"y".repeat(70_000),
		`${"z".repeat(300)}\uDFFF`,
		new Uint8Array(0),
		new Uint8Array(300).fill(7),
		new Uint8Array(new ArrayBuffer(16), 4, 8),
		[],
		[1, [2, [3]]],
		new Map(),
		new Map<CBORValue, CBORValue>([
			["b", 1],
			["a", 2],
			[10, 3],
			[-1, 4],
			[new Uint8Array([1]), 5],
			[[1], 6],
		]),
		new Map<CBORValue, CBORValue>([
			[1, "x"],
			[1n, "y"],
		]),
		new Map<CBORValue, CBORValue>([
			[0, "x"],
			[-0, "y"],
		]),
		new Map<CBORValue, CBORValue>([
			[new Uint8Array([1]), "x"],
			[new Uint8Array([1]), "y"],
		]),
		new Tagged(0, "2013-03-21T20:04:00Z"),
		new Tagged(2n ** 64n - 1n, 1),
		new Tagged(2n ** 64n, 1),
		new Tagged(-1, 1),
		new Tagged(1.5, 1),
		new Simple(0),
		new Simple(19),
		new Simple(20),
		new Simple(32),
		new Simple(255),
		new Simple(256),
		{},
		Symbol("x"),
		() => 1,
		new Date(0),
	];
	let cycle: unknown[] = [];
	cycle.push(cycle);
	list.push(cycle);
	let shared = [1];
	list.push([shared, shared]);
	for (let pad = 0; pad < 12; pad++) {
		let filler = Array.from({ length: 1_365 + pad }, (_, index) => `${"é".repeat(index % 3)}ab`);
		list.push([
			...filler,
			"",
			"x",
			"ü",
			"😀",
			new Map([["k", 1.5]]),
			Uint8Array.of(1, 2),
			2n ** 70n,
		]);
	}
	for (let index = 0; index < 2_000; index++) {
		let exponent = Math.floor(next() * 80) - 40;
		let number = (next() - 0.5) * 2 ** exponent;
		list.push(number, Math.round(number), Math.fround(number));
		let width = Math.floor(next() * 64);
		list.push(BigInt(Math.floor(next() * 2 ** 32)) << BigInt(width));
		let codes = Array.from({ length: Math.floor(next() * 6) }, () => {
			let pick = next();
			if (pick < 0.4) return Math.floor(next() * 0x80);
			if (pick < 0.7) return Math.floor(next() * 0x800);
			if (pick < 0.9) return Math.floor(next() * 0x10000);
			return 0xd800 + Math.floor(next() * 0x800);
		});
		list.push(String.fromCharCode(...codes));
	}
	return list;
}

/** Valid documents of every major type, to mutate and truncate. */
function documents(): Uint8Array[] {
	let list: CBORValue[] = [
		new Map<CBORValue, CBORValue>([
			["fmt", "packed"],
			[
				"attStmt",
				new Map<CBORValue, CBORValue>([
					["alg", -7],
					["sig", Uint8Array.of(1, 2, 3)],
				]),
			],
			["authData", Uint8Array.of(9, 8, 7, 6)],
		]),
		new Map<CBORValue, CBORValue>([
			[1, 2],
			[3, -7],
			[-1, 1],
			[-2, Uint8Array.of(4, 5)],
		]),
		[1.5, 0.1, 65504, -0, Number.NaN, 2n ** 70n, -(2n ** 70n), 2 ** 40, -(2 ** 40)],
		new Tagged(18, ["ü水😀", new Map([[4, "kid"]]), null, true, undefined]),
		[new Simple(16), new Simple(200), 23, 24, 255, 256, 65535, 65536],
	];
	let encoded = list.map((value) => {
		let result = encode(value);
		if (isFailure(result)) throw result.error;
		return result.data;
	});
	encoded.push(
		Uint8Array.of(0x9f, 0x01, 0x5f, 0x41, 0x61, 0x41, 0x62, 0xff, 0x7f, 0x61, 0x63, 0xff, 0xff),
		Uint8Array.of(0xbf, 0x61, 0x61, 0x01, 0x61, 0x62, 0x9f, 0xff, 0xff),
		Uint8Array.of(0xa2, 0x18, 0x01, 0x00, 0x19, 0x00, 0x02, 0x00),
	);
	return encoded;
}

/**
 * Every decode input: exhaustive short inputs, UTF-8 payloads, mutations and random bytes.
 *
 * @yields One input at a time, in the same order on every run.
 */
function* decodeInputs(): Generator<Uint8Array> {
	for (let first = 0; first < 256; first++) {
		yield Uint8Array.of(first);
		for (let second = 0; second < 256; second++) yield Uint8Array.of(first, second);
	}
	for (let a of UTF8_EDGES) {
		yield Uint8Array.of(0x61, a);
		for (let b of UTF8_EDGES) {
			yield Uint8Array.of(0x62, a, b);
			for (let c of UTF8_EDGES) {
				yield Uint8Array.of(0x63, a, b, c);
				yield Uint8Array.of(0x64, a, b, c, 0x80);
				yield Uint8Array.of(0x64, 0x41, a, b, c);
			}
		}
	}
	let next = random(12);
	for (let length = 4; length <= 40; length++) {
		for (let index = 0; index < 400; index++) {
			let payload = Array.from({ length }, () => UTF8_EDGES[Math.floor(next() * 20)] as number);
			yield Uint8Array.of(0x78, length, ...payload);
		}
	}
	for (let document of documents()) {
		for (let end = 0; end <= document.length; end++) yield document.subarray(0, end);
		for (let position = 0; position < document.length; position++) {
			for (let replacement of [0x00, 0x18, 0x1f, 0x5f, 0x7f, 0x9f, 0xbf, 0xf9, 0xfb, 0xff]) {
				let copy = document.slice();
				copy[position] = replacement;
				yield copy;
			}
		}
	}
	for (let index = 0; index < 20_000; index++) {
		let length = 3 + Math.floor(next() * 10);
		yield Uint8Array.from({ length }, () => Math.floor(next() * 256));
	}
}

describe("behavior", () => {
	test("decode and decodeFirst answer the corpus as pinned", () => {
		let lines = (function* () {
			for (let input of decodeInputs()) yield decodeOutcomes(input);
		})();
		expect(digest(lines)).toBe("79d0dc6f64c026f6c4f166c25961ab417127b21f98e25269f18f340e67f537fa");
	});

	test("encode answers the corpus as pinned", () => {
		expect(digest(values().map(encodeOutcome))).toBe(
			"331685eba7932accfbf521b43177e899ec9a8b27a464f92c2b0abf0e45bf4c89",
		);
	});
});
