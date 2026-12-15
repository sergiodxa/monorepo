/**
 * Every case the CBOR benchmarks time against the CBOR libraries on npm: WebAuthn attestation
 * objects, COSE keys and CWTs read per request, API responses, large arrays and tags, each
 * decoded and encoded. `bun run bench --only cbor` reads this list.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { BenchCase, LibraryDefinition, Suite } from "@sdxc/bench";

import { CBORTag, decodeCBOR, encodeCBOR } from "@levischuck/tiny-cbor";
import { defineCase } from "@sdxc/bench";
import { isFailure } from "@sdxc/result";
import { Decoder, Encoder, Tag as CborXTag } from "cbor-x";
import { decode as cbor2Decode, encode as cbor2Encode, Tag as Cbor2Tag } from "cbor2";
import {
	decode as cborgDecode,
	encode as cborgEncode,
	rfc8949EncodeOptions,
	Tagged as CborgTagged,
} from "cborg";
import { bigIntDecoder, bigIntEncoder, bigNegIntDecoder, dateDecoder } from "cborg/taglib";

import type { CBORValue } from "../src/index.js";

import { decode, encode, Tagged } from "../src/index.js";

/** Distinct documents per small case. */
const COUNT = 1_000;

/** Passes over the small documents per sample, so a row reads in milliseconds. */
const PASSES = 10;

/**
 * cbor-x in its spec-compliant mode: maps decode to `Map`, no record extension (tag 105) and so
 * no code generated from the input, and a `Uint8Array` encodes as a plain byte string.
 */
const CBOR_X = new Encoder({
	useRecords: false,
	mapsAsObjects: false,
	tagUint8Array: false,
	variableMapSize: true,
});

/**
 * cbor-x's decoder in the same mode, copying byte strings out of the input as this package and
 * cborg do, so a later write to the input never reaches a decoded value.
 */
const CBOR_X_DECODER = new Decoder({ useRecords: false, mapsAsObjects: false, copyBuffers: true });

/** cbor2 reading maps into `Map`, so integer and byte-string keys keep their type. */
const CBOR2_DECODE = { preferMap: true };

/** cborg reading maps into `Map`, with the tags this suite's documents carry. */
const CBORG_DECODE = {
	useMaps: true,
	tags: Object.assign([], {
		1: dateDecoder,
		2: bigIntDecoder,
		3: bigNegIntDecoder,
		18: CborgTagged.decoder(18),
	}),
};

/** cborg writing bignums for integers beyond 64 bits. */
const CBORG_ENCODE = { typeEncoders: { bigint: bigIntEncoder } };

/** cbor2 in its core deterministic encoding mode (CDE), which sorts map keys bytewise. */
const CBOR2_CDE = { cde: true };

/** Runs `pass` {@link PASSES} times and returns the last pass, so only one pass stays retained. */
function repeat<output>(pass: () => output): output {
	let last = pass();
	for (let index = 1; index < PASSES; index++) last = pass();
	return last;
}

/** A seeded generator, so every process times the same documents. */
function random(seed: number): () => number {
	let state = seed;
	return () => {
		state = (state + 0x6d2b79f5) | 0;
		let mixed = Math.imul(state ^ (state >>> 15), 1 | state);
		mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)) ^ mixed;
		return ((mixed ^ (mixed >>> 14)) >>> 0) / 4_294_967_296;
	};
}

/** `length` random bytes. */
function bytes(next: () => number, length: number): Uint8Array<ArrayBuffer> {
	let out = new Uint8Array(length);
	for (let index = 0; index < length; index++) out[index] = Math.floor(next() * 256);
	return out;
}

/** A random word of lowercase letters, `length` long. */
function word(next: () => number, length: number): string {
	let text = "";
	for (let index = 0; index < length; index++) {
		text += String.fromCharCode(97 + Math.floor(next() * 26));
	}
	return JSON.parse(JSON.stringify(text)) as string;
}

/** Encodes with this package, which every input below is valid for. */
function encoded(value: CBORValue): Uint8Array<ArrayBuffer> {
	let result = encode(value);
	if (isFailure(result)) throw result.error;
	return result.data;
}

/** Decodes with this package, failing loudly so a broken input never times an error path. */
function decoded(input: Uint8Array): CBORValue {
	let result = decode(input);
	if (isFailure(result)) throw result.error;
	return result.data;
}

/**
 * {@link COUNT} WebAuthn attestation objects in packed format: an ES256 signature and 164 bytes
 * of authenticator data holding a COSE key, entries in deterministic order.
 */
function attestations(): CBORValue[] {
	let next = random(1);
	return Array.from(
		{ length: COUNT },
		() =>
			new Map<CBORValue, CBORValue>([
				["fmt", "packed"],
				[
					"attStmt",
					new Map<CBORValue, CBORValue>([
						["alg", -7],
						["sig", bytes(next, 71)],
					]),
				],
				["authData", bytes(next, 164)],
			]),
	);
}

/** {@link COUNT} EC2 P-256 COSE keys, labels in deterministic order. */
function coseKeys(): CBORValue[] {
	let next = random(2);
	return Array.from(
		{ length: COUNT },
		() =>
			new Map<CBORValue, CBORValue>([
				[1, 2],
				[3, -7],
				[-1, 1],
				[-2, bytes(next, 32)],
				[-3, bytes(next, 32)],
			]),
	);
}

/** {@link COUNT} CWTs: COSE_Sign1 (tag 18) over a claims set, as `[outer, claims]` bytes. */
function cwts(): [Uint8Array, Uint8Array][] {
	let next = random(3);
	return Array.from({ length: COUNT }, (_, index) => {
		let claims = encoded(
			new Map<CBORValue, CBORValue>([
				[1, "https://issuer.example.com"],
				[2, word(next, 12)],
				[3, "https://api.example.com"],
				[4, 1_800_000_000 + index],
				[5, 1_700_000_000 + index],
				[6, 1_700_000_000 + index],
				[7, bytes(next, 16)],
			]),
		);
		let outer = encoded(
			new Tagged(18, [
				encoded(new Map([[1, -7]])),
				new Map<CBORValue, CBORValue>([[4, bytes(next, 16)]]),
				claims,
				bytes(next, 64),
			]),
		);
		return [outer, claims];
	});
}

/** An API response of {@link COUNT} user records, keys in deterministic order. */
function records(): CBORValue[] {
	let next = random(4);
	return Array.from(
		{ length: COUNT },
		(_, index) =>
			new Map<CBORValue, CBORValue>([
				["id", 100_000 + index],
				["name", `${word(next, 6)} ${word(next, 8)}`],
				["tags", [word(next, 5), word(next, 7)]],
				["email", `${word(next, 8)}@example.com`],
				["score", next() * 1_000],
				["active", next() < 0.5],
				["created", 1_700_000_000 + Math.floor(next() * 10_000_000)],
			]),
	);
}

/** Words a post's text draws from, mostly ASCII with the accents and emoji user text carries. */
const WORDS = [
	"the",
	"cbor",
	"encoding",
	"café",
	"naïve",
	"data",
	"item",
	"map",
	"über",
	"🚀",
	"value",
	"señal",
];

/** Words drawn from {@link WORDS} until the text is at least `length` characters long. */
function sentence(next: () => number, length: number): string {
	let words: string[] = [];
	let size = 0;
	while (size < length) {
		let picked = WORDS[Math.floor(next() * WORDS.length)] as string;
		words.push(picked);
		size += picked.length + 1;
	}
	return words.join(" ");
}

/** An API response of {@link COUNT} posts, each with a title and a body of about 400 characters. */
function posts(): CBORValue[] {
	let next = random(9);
	let texts = JSON.parse(
		JSON.stringify(Array.from({ length: COUNT }, () => [sentence(next, 40), sentence(next, 400)])),
	) as [string, string][];
	return texts.map(
		([title, body], index) =>
			new Map<CBORValue, CBORValue>([
				["id", index],
				["body", body],
				["title", title],
			]),
	);
}

/**
 * 50,000 integers spread over every argument width up to 32 bits, half of them negative; a
 * longer array would pass this package's default `maxItems` of 100,000 with its own item.
 */
function integers(): number[] {
	let next = random(5);
	return Array.from({ length: 50_000 }, () => {
		let magnitude = Math.floor(next() * 2 ** Math.floor(next() * 32));
		return next() < 0.5 ? magnitude : -1 - magnitude;
	});
}

/** 50,000 doubles that need all 64 bits, as measurements or coordinates do. */
function doubles(): number[] {
	let next = random(6);
	return Array.from({ length: 50_000 }, () => (next() - 0.5) * 360 + next() * 2 ** -30);
}

/** 10,000 byte strings of a kibibyte each, as a batch of signatures or chunks carries. */
function blobs(): Uint8Array<ArrayBuffer>[] {
	let next = random(7);
	return Array.from({ length: 10_000 }, () => bytes(next, 1_024));
}

/** 5,000 epoch dates (tag 1) and 5,000 128-bit bignums (tag 2), as every library models them. */
function tagged(): { dates: number[]; bignums: bigint[] } {
	let next = random(8);
	let dates = Array.from({ length: 5_000 }, () => 1_700_000_000 + Math.floor(next() * 1e8));
	let bignums = Array.from(
		{ length: 5_000 },
		() => (BigInt(Math.floor(next() * 2 ** 52)) << 76n) | BigInt(Math.floor(next() * 2 ** 52)),
	);
	return { dates, bignums };
}

/** `tagged()` in this package's model: `Tagged` dates and plain bigints. */
function ownTags({ dates, bignums }: ReturnType<typeof tagged>): CBORValue {
	return [...dates.map((date) => new Tagged(1, date)), ...bignums];
}

/**
 * Brings a decoded value to one neutral form: maps become entry lists, byte strings plain arrays
 * and every tag model `{ tag, value }`, with dates in epoch seconds.
 */
function neutral(value: unknown): unknown {
	if (value instanceof Map) {
		return { map: [...value].map(([key, item]) => [neutral(key), neutral(item)]) };
	}
	if (value instanceof Uint8Array) return { bytes: [...value] };
	if (Array.isArray(value)) return value.map(neutral);
	if (value instanceof Date) return { tag: 1, value: value.getTime() / 1000 };
	if (value instanceof Tagged || value instanceof CborXTag || value instanceof CborgTagged) {
		return { tag: value.tag, value: neutral(value.value) };
	}
	if (value instanceof Cbor2Tag) return { tag: value.tag, value: neutral(value.contents) };
	if (value instanceof CBORTag) return { tag: value.tag, value: neutral(value.value) };
	if (typeof value === "bigint") return { bigint: value.toString() };
	return value;
}

/** Why `output` differs from `reference`, comparing encoded bytes or neutral decoded values. */
function verify(output: unknown, reference: unknown): string | undefined {
	if (output instanceof Uint8Array && reference instanceof Uint8Array) {
		if (output.length !== reference.length)
			return `${output.length} bytes, not ${reference.length}`;
		for (let index = 0; index < output.length; index++) {
			if (output[index] !== reference[index]) return `byte ${index} differs`;
		}
		return undefined;
	}
	if (Array.isArray(output) && output[0] instanceof Uint8Array) {
		let list = reference as Uint8Array[];
		for (let index = 0; index < output.length; index++) {
			let reason = verify(output[index], list[index]);
			if (reason) return `document ${index}: ${reason}`;
		}
		return undefined;
	}
	let left = JSON.stringify(neutral(output));
	let right = JSON.stringify(neutral(reference));
	return left === right ? undefined : "decoded value differs";
}

/** The libraries that decode, each reading one encoded document. */
const DECODERS: { name: string; package?: string; decode: (input: Uint8Array) => unknown }[] = [
	{ name: "@sdxc/cbor", decode: decoded },
	{ name: "cbor-x", package: "cbor-x", decode: (input) => CBOR_X_DECODER.decode(input) },
	{ name: "cborg", package: "cborg", decode: (input) => cborgDecode(input, CBORG_DECODE) },
	{ name: "cbor2", package: "cbor2", decode: (input) => cbor2Decode(input, CBOR2_DECODE) },
	{ name: "tiny-cbor", package: "@levischuck/tiny-cbor", decode: (input) => decodeCBOR(input) },
];

/**
 * A decode row over `documents`, each decoded once per call.
 *
 * @param skip Libraries left out of the row because they model the input differently.
 */
function decodeCase(name: string, build: () => CBORValue[], skip: string[] = []): BenchCase {
	return defineCase({
		name,
		input: () => build().map(encoded),
		libraries: DECODERS.filter((library) => !skip.includes(library.name)).map(
			(library): LibraryDefinition<Uint8Array[]> => ({
				name: library.name,
				...(library.package ? { package: library.package } : {}),
				run: (inputs) => repeat(() => inputs.map((input) => library.decode(input))),
			}),
		),
	});
}

/** A decode row over one large document. */
function decodeOne(name: string, build: () => CBORValue, skip: string[] = []): BenchCase {
	return defineCase({
		name,
		input: () => encoded(build()),
		libraries: DECODERS.filter((library) => !skip.includes(library.name)).map(
			(library): LibraryDefinition<Uint8Array> => ({
				name: library.name,
				...(library.package ? { package: library.package } : {}),
				run: (input) => library.decode(input),
			}),
		),
	});
}

/** The libraries that encode, each writing one value already in its own model. */
const ENCODERS: { name: string; package?: string; encode: (value: any) => Uint8Array }[] = [
	{ name: "@sdxc/cbor", encode: encoded },
	{ name: "cbor-x", package: "cbor-x", encode: (value) => CBOR_X.encode(value) },
	{ name: "cborg", package: "cborg", encode: (value) => cborgEncode(value, CBORG_ENCODE) },
	{ name: "cbor2", package: "cbor2", encode: (value) => cbor2Encode(value) },
	{ name: "tiny-cbor", package: "@levischuck/tiny-cbor", encode: (value) => encodeCBOR(value) },
];

/** An encode row writing each of `documents` once per call. */
function encodeCase(name: string, build: () => CBORValue[], skip: string[] = []): BenchCase {
	return defineCase({
		name,
		input: build,
		libraries: ENCODERS.filter((library) => !skip.includes(library.name)).map(
			(library): LibraryDefinition<CBORValue[]> => ({
				name: library.name,
				...(library.package ? { package: library.package } : {}),
				run: (values) => repeat(() => values.map((value) => library.encode(value))),
			}),
		),
	});
}

/** An encode row writing one large value. */
function encodeOne(name: string, build: () => CBORValue, skip: string[] = []): BenchCase {
	return defineCase({
		name,
		input: build,
		libraries: ENCODERS.filter((library) => !skip.includes(library.name)).map(
			(library): LibraryDefinition<CBORValue> => ({
				name: library.name,
				...(library.package ? { package: library.package } : {}),
				run: (value) => library.encode(value),
			}),
		),
	});
}

/** Reading a CWT: the COSE_Sign1 envelope, then the claims set its payload carries. */
const DECODE_CWT: BenchCase = defineCase({
	name: "decode 1,000 CWTs ×10",
	input: cwts,
	libraries: DECODERS.map((library): LibraryDefinition<[Uint8Array, Uint8Array][]> => ({
		name: library.name,
		...(library.package ? { package: library.package } : {}),
		run: (inputs) =>
			repeat(() =>
				inputs.map(([outer, claims]) => [library.decode(outer), library.decode(claims)]),
			),
	})),
});

/** Tagged dates and bignums, given to each encoder in its own model of a tag. */
const ENCODE_TAGS: BenchCase = defineCase({
	name: "encode 10,000 dates and bignums",
	input: tagged,
	libraries: [
		{ name: "@sdxc/cbor", run: (input) => encoded(ownTags(input)) },
		{
			name: "cbor-x",
			package: "cbor-x",
			run: ({ dates, bignums }) =>
				CBOR_X.encode([...dates.map((date) => new CborXTag(date, 1)), ...bignums]),
		},
		{
			name: "cborg",
			package: "cborg",
			run: ({ dates, bignums }) =>
				cborgEncode([...dates.map((date) => new CborgTagged(1, date)), ...bignums], CBORG_ENCODE),
		},
		{
			name: "cbor2",
			package: "cbor2",
			run: ({ dates, bignums }) =>
				cbor2Encode([...dates.map((date) => new Cbor2Tag(1, date)), ...bignums]),
		},
	],
});

/**
 * Deterministic encoding (RFC 8949 §4.2.1) of records whose keys arrive in reverse order, so
 * every library sorts them: cborg with its RFC 8949 sorter, cbor2 in its CDE mode.
 */
const ENCODE_DETERMINISTIC: BenchCase = defineCase({
	name: "encode 1,000 records deterministically",
	input: () =>
		records().map(
			(record) => new Map([...(record as Map<CBORValue, CBORValue>)].reverse()) as CBORValue,
		),
	libraries: [
		{ name: "@sdxc/cbor", run: (values) => values.map(encoded) },
		{
			name: "cborg",
			package: "cborg",
			run: (values) => values.map((value) => cborgEncode(value, rfc8949EncodeOptions)),
		},
		{
			name: "cbor2",
			package: "cbor2",
			run: (values) => values.map((value) => cbor2Encode(value, CBOR2_CDE)),
		},
	],
});

/** The whole suite, decoding first, in the order the README lists the rows. */
export const SUITE: Suite = {
	layout: "tables",
	external: ["cbor-x"],
	verify,
	cases: [
		decodeCase("decode 1,000 attestation objects ×10", attestations),
		decodeCase("decode 1,000 COSE keys ×10", coseKeys),
		DECODE_CWT,
		decodeOne("decode 1,000 records", () => records()),
		decodeOne("decode 1,000 posts", () => posts()),
		decodeOne("decode 50,000 integers", integers),
		decodeOne("decode 50,000 doubles", doubles),
		decodeOne("decode 10,000 byte strings of 1 KiB", blobs, ["cbor2"]),
		decodeOne("decode 10,000 dates and bignums", () => ownTags(tagged()), ["tiny-cbor"]),
		encodeCase("encode 1,000 attestation objects ×10", attestations),
		encodeCase("encode 1,000 COSE keys ×10", coseKeys),
		encodeOne("encode 1,000 records", () => records()),
		encodeOne("encode 1,000 posts", () => posts()),
		encodeOne("encode 50,000 integers", integers),
		encodeOne("encode 50,000 doubles", doubles),
		encodeOne("encode 10,000 byte strings of 1 KiB", blobs),
		ENCODE_TAGS,
		ENCODE_DETERMINISTIC,
	],
};
