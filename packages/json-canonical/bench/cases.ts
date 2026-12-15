/**
 * Every case the JSON canonicalization benchmarks time against the RFC 8785 and sorted-key
 * serializers on npm: keys and webhook bodies signed per request, an API response, a numeric
 * GeoJSON document and deep nesting. `bun run bench --only json-canonical` reads this list.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { BenchCase, LibraryDefinition, Suite } from "@sdxc/bench";

import { defineCase } from "@sdxc/bench";
import { unwrap } from "@sdxc/result";
import erdtmanCanonicalize from "canonicalize";
import fastJsonStableStringify from "fast-json-stable-stringify";
import { canonicalize as jsonCanonicalize } from "json-canonicalize";
import jsonStableStringify from "json-stable-stringify";
import safeStableStringify from "safe-stable-stringify";

import { canonicalize } from "../src/index.js";

/** Distinct documents per small case, each canonicalized {@link PASSES} times per sample. */
const COUNT = 1_000;

/** Passes over the small documents per sample, so a row reads in milliseconds. */
const PASSES = 10;

/**
 * Where the timed calls leave a character of every string they produce. Reading one character
 * makes each library hand over a finished string, as hashing or signing it does, so a string
 * built as a rope pays for joining its pieces inside the row that built it.
 */
const SINK = { code: 0 };

/** Letters a base64url key coordinate or an id draws from. */
const ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_";

/** Names a medium document's records carry, mixing ASCII with accents, CJK and emoji. */
const NAMES = ["Ada Lovelace", "José Martínez", "Zoë Saldaña", "李小龍", "Ana 🌱 Gómez", "O'Brien"];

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

/** `length` characters of {@link ALPHABET}. */
function token(next: () => number, length: number): string {
	let text = "";
	for (let index = 0; index < length; index++) text += ALPHABET[Math.floor(next() * 64)];
	return text;
}

/** Round-trips `value` through JSON text, so every library reads what `JSON.parse` hands a server. */
function parsed<value>(value: value): value {
	return JSON.parse(JSON.stringify(value)) as value;
}

/** {@link COUNT} P-256 public JWKs, members in the order a key store writes them. */
function jwks(): unknown[] {
	let next = random(1);
	return parsed(
		Array.from({ length: COUNT }, () => ({
			kty: "EC",
			use: "sig",
			kid: token(next, 22),
			crv: "P-256",
			x: token(next, 43),
			y: token(next, 43),
			alg: "ES256",
		})),
	);
}

/** {@link COUNT} payment webhook bodies of about a kilobyte, nested three levels deep. */
function webhooks(): unknown[] {
	let next = random(2);
	return parsed(
		Array.from({ length: COUNT }, (_, index) => ({
			id: `evt_${token(next, 24)}`,
			object: "event",
			type: "payment_intent.succeeded",
			api_version: "2026-11-01",
			created: 1_790_000_000 + index * 37,
			livemode: false,
			pending_webhooks: 1,
			request: { id: `req_${token(next, 14)}`, idempotency_key: token(next, 36) },
			data: {
				object: {
					id: `pi_${token(next, 24)}`,
					object: "payment_intent",
					amount: Math.floor(next() * 100_000),
					amount_received: Math.floor(next() * 100_000),
					currency: "usd",
					customer: `cus_${token(next, 14)}`,
					description: `Order #${index} — 2 × café`,
					status: "succeeded",
					capture_method: "automatic",
					payment_method_types: ["card", "link"],
					metadata: { order_id: String(10_000 + index), channel: "web", note: null },
					charges: [
						{
							id: `ch_${token(next, 24)}`,
							paid: true,
							refunded: false,
							amount: Math.floor(next() * 100_000),
							fee: Math.round(next() * 300) / 100,
							card: { brand: "visa", last4: "4242", exp_month: 12, exp_year: 2030 },
						},
					],
				},
			},
		})),
	);
}

/** An API response of 500 user records, about 250 KB of mixed strings, numbers and nesting. */
function apiResponse(): unknown {
	let next = random(3);
	return parsed({
		object: "list",
		has_more: true,
		url: "/v1/users?limit=500",
		data: Array.from({ length: 500 }, (_, index) => ({
			id: index + 1,
			name: NAMES[index % NAMES.length],
			email: `user${index}@example.com`,
			bio: `Writes about "JSON", \\escapes\\ and newlines\n${token(next, 40)}`,
			active: next() > 0.3,
			score: Math.round(next() * 10_000) / 100,
			ratio: next(),
			created_at: new Date(1_700_000_000_000 + index * 86_400_000).toISOString(),
			tags: ["admin", "beta", "eu", "trial"].filter(() => next() > 0.5),
			address: {
				street: `${Math.floor(next() * 999)} Main St`,
				city: "Zürich",
				postcode: token(next, 5),
				geo: { lat: next() * 180 - 90, lng: next() * 360 - 180 },
			},
			manager: index % 7 === 0 ? null : { id: Math.floor(next() * 500), team: token(next, 8) },
		})),
	});
}

/** A GeoJSON collection of 400 polygons, about 1 MB, nearly all of it full-precision doubles. */
function geoJson(): unknown {
	let next = random(4);
	return parsed({
		type: "FeatureCollection",
		features: Array.from({ length: 400 }, (_, index) => ({
			type: "Feature",
			id: index,
			properties: { name: `Parcel ${index}`, area: next() * 1e6, elevation: next() * 4_000 },
			geometry: {
				type: "Polygon",
				coordinates: [
					Array.from({ length: 60 }, () => [next() * 360 - 180, next() * 180 - 90, next() * 1e3]),
				],
			},
		})),
	});
}

/** A document 500 levels deep, alternating objects and one-element arrays, built {@link COUNT}÷10 times. */
function deepDocuments(): unknown[] {
	return Array.from({ length: COUNT / 10 }, (_, document) => {
		let node: unknown = { leaf: true, document };
		for (let level = 500; level > 0; level--) {
			node = level % 2 ? { level, next: node, tag: "n" } : [node];
		}
		return parsed(node);
	});
}

/** Canonicalizes every document in a list {@link PASSES} times, reading each result once. */
function each(serialize: (value: unknown) => string | undefined, passes = PASSES) {
	return (values: unknown[]) => {
		let last = "";
		let code = 0;
		for (let pass = 0; pass < passes; pass++) {
			for (let value of values) {
				last = serialize(value) ?? "";
				code += last.charCodeAt(last.length - 1);
			}
		}
		SINK.code = code;
		return last;
	};
}

/** Every library's serializer, this package first as the reference the others must match. */
const SERIALIZERS: [name: string, serialize: (value: unknown) => string | undefined][] = [
	["@sdxc/json-canonical", (value) => unwrap(canonicalize(value))],
	["canonicalize", (value) => erdtmanCanonicalize(value)],
	["json-canonicalize", (value) => jsonCanonicalize(value)],
	["fast-json-stable-stringify", (value) => fastJsonStableStringify(value)],
	["safe-stable-stringify", (value) => safeStableStringify(value)],
	["json-stable-stringify", (value) => jsonStableStringify(value)],
];

/** One case canonicalizing what `input` builds, with `wrap` turning a serializer into its run. */
function serializeCase<input>(
	name: string,
	input: () => input,
	wrap: (serialize: (value: unknown) => string | undefined) => (value: input) => string,
): BenchCase {
	return defineCase({
		name,
		input,
		libraries: SERIALIZERS.map(([library, serialize], index): LibraryDefinition<input> => ({
			name: library,
			...(index === 0 ? {} : { package: library }),
			run: wrap(serialize),
		})),
	});
}

/** Per-request signing and hashing, a medium response, a numeric document and deep nesting. */
export const SUITE: Suite = {
	layout: "tables",
	cases: [
		serializeCase("10,000 JWKs", jwks, each),
		serializeCase("10,000 webhook bodies", webhooks, each),
		serializeCase(
			"API response of 250 KB, 4 times",
			() => [apiResponse()],
			(serialize) => each(serialize, 4),
		),
		serializeCase(
			"GeoJSON of 1 MB, 3 times",
			() => [geoJson()],
			(serialize) => each(serialize, 3),
		),
		serializeCase("100 documents 500 levels deep", deepDocuments, (serialize) =>
			each(serialize, 1),
		),
	],
	verify(output, reference) {
		if (output === reference) return undefined;
		return `wrote ${String(output).slice(0, 60)}`;
	},
};
