/**
 * The field values the comparison parses and serializes, taken from the headers callers
 * read and write, and a normalizer that brings each library's own value model to one
 * shape, so `verify` can tell whether two libraries read a field the same way.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import * as sh from "structured-headers";

import { Decimal, DisplayString } from "../src/index.js";

/** A 256-byte RSA-PSS signature, base64 encoded as a `Signature` field carries it. */
const SIGNATURE_BASE64 =
	"P0wLUszWQjoi54udOtydf9IWTfNhy+r53jGFj9XZuP4uKwxyJo1RSHi+oEF1FuX6O29d+lbxwwBao1BAgadijW+7O/PyezlTnqAOVPWx9GlyntiCiHzC87qmSQjvu1CFyFuWSjdGa3qLYYlNm7pVaJFalQiKWnUaqfT4LyttaXyoyZW84jS8gyarxAiWI97mPXU+OVM64+HVBHmnEsS+lTeIsEQo36T3NFf2CujWARPQg53r58RmpZ+J9eKR2CD6IJQvacn5A4Ix5BUAVGqlyp8JYm+S/CWJi31PNUjRRCusCVRj05NrxABNFv3r5S9IXf2fYJK+eyW4AiGVMvMcOg==";

/** A 32-byte digest, base64 encoded. */
const SHA256_BASE64 = "X48E9qOokqqrvdts8nOJRJN3OWDUoyWxBf7kbu9DBPE=";

/** A 64-byte digest, base64 encoded. */
const SHA512_BASE64 =
	"WZDPaVn/7XgHaAy8pmojAkGWoRx2UFChF41A2svX+TaPm+AbwAgBWnrIiYllu7BNNyealdVLvRwEmTHWXvJwew==";

/**
 * List fields: an `Accept-CH` token list, `Cache-Status` and `Proxy-Status` hops with
 * parameters, `Sec-CH-UA` brands, `Accept` media ranges with Decimal weights, Inner Lists
 * with parameters, and bare Integers and Decimals.
 */
export const LIST_FIELDS: string[] = [
	"Sec-CH-UA-Platform-Version, Sec-CH-UA-Model, Sec-CH-UA-Full-Version-List, Sec-CH-UA-Arch, Sec-CH-UA-Bitness",
	'ExampleCache; hit, OriginCache; fwd=uri-miss; collapsed; stored; ttl=376; key="/assets/app.4f2a9c.js"',
	'proxy.example.net; error=http_request_error; details="Upstream returned 502", ExampleCDN; error=connection_timeout; received-status=504',
	'"Chromium";v="124", "Google Chrome";v="124", "Not-A.Brand";v="99"',
	"text/html, application/xhtml+xml, application/xml;q=0.9, image/avif, image/webp, */*;q=0.8",
	'("en-US" "en";q=0.9 "es";q=0.8);lang, (gzip br zstd);enc, ?1;mobile',
	"1, 42, -17, 9999999, 0.5, 123.456, -0.25",
	'CDN-A; hit; ttl=60; detail="stale-while-revalidate", CDN-B; fwd=stale; fwd-status=200; stored; ttl=-12',
];

/**
 * Dictionary fields: `Priority`, `Permissions-Policy`, `Signature-Input`, `Signature`,
 * `Content-Digest` and `CDN-Cache-Control`, one mixing every member shape, and one of
 * bare flags.
 */
export const DICTIONARY_FIELDS: string[] = [
	"u=1, i",
	'geolocation=(self "https://maps.example.com"), camera=(), microphone=*, fullscreen=(self), payment=()',
	'sig1=("@method" "@target-uri" "@authority" "content-digest" "content-type");created=1618884473;keyid="test-key-rsa-pss";alg="rsa-pss-sha512";expires=1618884773;nonce="b3k2pp5k7z-50gnwp.yemd"',
	`sig1=:${SIGNATURE_BASE64}:`,
	`sha-256=:${SHA256_BASE64}:, sha-512=:${SHA512_BASE64}:`,
	"max-age=3600, stale-while-revalidate=60, stale-if-error=86400, public, immutable",
	'a=1, b=2;x=?0, c=(1 2 3);y="z", d=token/value, e=?1, f=-4.5',
	'report-to="endpoint-1", include-subdomains, max-age=31536000, preload',
];

/**
 * Item fields: `Idempotency-Key`, client hints, `Content-Length`-style Integers, Decimals,
 * Tokens with parameters, Byte Sequences and Dates.
 */
export const ITEM_FIELDS: string[] = [
	'"8e03978e-40d5-43e8-bc93-6894a57f9324"',
	"?0",
	'"macOS"',
	"1048576",
	"0.875",
	"text/html;charset=utf-8;q=0.9",
	`:${SHA256_BASE64}:`,
	"@1659578233",
	'"a \\"quoted\\" value with \\\\ backslash"',
	'"tag";a=1;b=?0;c=token;d=:AQID:',
];

/** Display String items, which only some libraries parse. */
export const DISPLAY_STRING_FIELDS: string[] = [
	'%"This is intended for display to %c3%bcsers."',
	'%"f%c3%bc%c3%bc"',
	'%"%e2%82%ac 9.99 per month"',
	'%"plain ASCII text only"',
	'%"%e6%97%a5%e6%9c%ac%e8%aa%9e %f0%9f%98%80 %25 %22quoted%22"',
];

/**
 * Field values every library rejects: trailing commas, unclosed strings and inner lists,
 * uppercase keys, bad escapes, out-of-range numbers, characters outside ASCII.
 */
export const MALFORMED_FIELDS: Array<{ text: string; type: "list" | "dictionary" | "item" }> = [
	{ text: "a, b,", type: "list" },
	{ text: '"unterminated', type: "item" },
	{ text: "(a b", type: "list" },
	{ text: "A=1", type: "dictionary" },
	{ text: '"bad \\n escape"', type: "item" },
	{ text: "1234567890123456", type: "item" },
	{ text: "1.2345", type: "item" },
	{ text: "a=1,,b=2", type: "dictionary" },
	{ text: ":not base64!:", type: "item" },
	{ text: "?2", type: "item" },
	{ text: "a;B=1", type: "list" },
	{ text: "1 2", type: "item" },
];

/** A bare item in a library-neutral form. */
type Bare = number | boolean | [kind: "s" | "t" | "b" | "d" | "ds", value: string | number];

/** Parameters as ordered key-value pairs. */
type Params = Array<[string, Bare]>;

/** A member in a library-neutral form. */
type Member = ["item", Bare, Params] | ["inner", Array<["item", Bare, Params]>, Params];

/**
 * Reads parameters from a `Map`, a plain or null-prototype object, or `null` for none.
 *
 * @param params - One library's parameters
 * @returns Ordered pairs
 */
function normalizeParams(params: unknown): Params {
	if (params === null || params === undefined) return [];
	let entries: Array<[string, unknown]> =
		params instanceof Map ? [...params.entries()] : Object.entries(params as object);
	return entries.map(([key, value]) => [key, normalizeBare(value)]);
}

/**
 * Reads a bare item: Tokens as a class with `value` or a registered symbol, bytes as a
 * `Uint8Array` or an `ArrayBuffer`, Decimals as a class with `valueOf` or a number.
 *
 * @param value - One library's bare item
 * @returns The neutral form
 */
function normalizeBare(value: unknown): Bare {
	if (typeof value === "number" || typeof value === "boolean") return value;
	if (typeof value === "string") return ["s", value];
	if (typeof value === "symbol") return ["t", Symbol.keyFor(value) ?? ""];
	if (value instanceof Date) return ["d", value.getTime()];
	if (value instanceof ArrayBuffer) return ["b", toHex(new Uint8Array(value))];
	if (value instanceof Uint8Array) return ["b", toHex(value)];
	if (value instanceof Decimal) return value.value;
	if (value instanceof DisplayString) return ["ds", value.value];
	if (value instanceof sh.DisplayString) return ["ds", String(value)];
	return ["t", String((value as { value: string }).value)];
}

/**
 * @param bytes - Bytes to compare
 * @returns Their hex digits
 */
function toHex(bytes: Uint8Array): string {
	let hex = "";
	for (let byte of bytes) hex += byte.toString(16).padStart(2, "0");
	return hex;
}

/**
 * Reads an Item or Inner List from a `[value, params]` tuple, an `{ items, params }` object
 * or a `{ value, params }` object whose value is an array of items.
 *
 * @param member - One library's member
 * @returns The neutral form
 */
function normalizeMember(member: unknown): Member {
	if (Array.isArray(member)) {
		let [value, params] = member as [unknown, unknown];
		if (Array.isArray(value)) {
			return ["inner", value.map((item) => normalizeItem(item)), normalizeParams(params)];
		}
		return ["item", normalizeBare(value), normalizeParams(params)];
	}
	let record = member as { items?: unknown[]; value?: unknown; params?: unknown };
	if (Array.isArray(record.items)) {
		return [
			"inner",
			record.items.map((item) => normalizeItem(item)),
			normalizeParams(record.params),
		];
	}
	if (Array.isArray(record.value)) {
		return [
			"inner",
			record.value.map((item) => normalizeItem(item)),
			normalizeParams(record.params),
		];
	}
	return ["item", normalizeBare(record.value), normalizeParams(record.params)];
}

/**
 * @param item - One library's Item
 * @returns The neutral form
 */
function normalizeItem(item: unknown): ["item", Bare, Params] {
	return normalizeMember(item) as ["item", Bare, Params];
}

/**
 * Brings one parsed field to the neutral form, given the type it was parsed as.
 *
 * @param type - The field's top-level type
 * @param value - One library's parsed value
 * @returns JSON text that equals another library's when they read the field the same way
 */
export function normalizeField(type: "list" | "dictionary" | "item", value: unknown): string {
	if (type === "item") return JSON.stringify(normalizeMember(value));
	if (type === "list")
		return JSON.stringify((value as unknown[]).map((member) => normalizeMember(member)));
	let entries: Array<[string, unknown]> =
		value instanceof Map ? [...value.entries()] : Object.entries(value as object);
	return JSON.stringify(entries.map(([key, member]) => [key, normalizeMember(member)]));
}
