/**
 * What every `#platform/signature` variant must answer, written once and run on each runtime:
 * the threads pool, workerd, Chromium and a Bun child process. Keys come from Web Crypto on the
 * runtime under test, so every signature a variant makes is checked by Web Crypto and back.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import { ALGORITHMS } from "../lib/algorithms.js";

import type { SignatureAlgorithm, SignatureKey, SignaturePlatform } from "./types.js";

/** One answer a variant computes, beside what it must equal, both plain JSON. */
export interface SignatureCase {
	name: string;
	run: (variant: SignaturePlatform) => Promise<{ actual: unknown; expected: unknown }>;
}

/** The signing input every signature case signs. */
const INPUT = "eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiIxIn0";

/** The same input with its last character changed. */
const TAMPERED = "eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiIxIn1";

/** Encodes text for Web Crypto calls. */
const ENCODER = new TextEncoder();

/** A JSON text past the length where a variant may switch base64 decoders. */
const LONG_TEXT = JSON.stringify({ sub: "user", scope: "x".repeat(200), name: "Ñandú 🦆" });

/**
 * Text as base64url, built from its UTF-8 bytes with `btoa`, which every runtime has.
 *
 * @param text - What to encode.
 */
function encodeText(text: string): string {
	let binary = "";
	for (let byte of ENCODER.encode(text)) binary += String.fromCharCode(byte);
	return btoa(binary).replaceAll("=", "").replaceAll("+", "-").replaceAll("/", "_");
}

/**
 * Bytes from base64url, decoded with `atob`, for checking what a variant signed.
 *
 * @param segment - A canonical, unpadded segment.
 */
function decodeBytes(segment: string): Uint8Array<ArrayBuffer> {
	let binary = atob(segment.replaceAll("-", "+").replaceAll("_", "/"));
	return Uint8Array.from(binary, (character) => character.charCodeAt(0));
}

/**
 * Bytes as unpadded base64url, for comparing a signature made by Web Crypto.
 *
 * @param bytes - What to encode.
 */
function encodeBytes(bytes: Uint8Array): string {
	return btoa(String.fromCharCode(...bytes))
		.replaceAll("=", "")
		.replaceAll("+", "-")
		.replaceAll("/", "_");
}

/** The bytes each base64url segment decodes to, `null` where the decoder refuses it. */
const BYTES: [string, number[] | null][] = [
	["", []],
	["AQID", [1, 2, 3]],
	["-_8", [251, 255]],
	["AQ", [1]],
	["AR", [1]],
	["AQ==", [1]],
	["A Q\nI\tD", [1, 2, 3]],
	["A", null],
	["AQ=", null],
	["+/8", null],
	["*", null],
	["AQé", null],
];

/** The text each segment decodes to as strict UTF-8, `null` where it is refused. */
const TEXTS: [string, string | null][] = [
	["eyJhIjoxfQ", '{"a":1}'],
	["w7E", "ñ"],
	[encodeText(LONG_TEXT), LONG_TEXT],
	["_w", null],
	["7aCA", null],
	["eyJhIjoxfQ*", null],
	[`${encodeText(LONG_TEXT)}*`, null],
];

/** Whether each segment is all ASCII. */
const ASCII: [string, boolean][] = [
	["", true],
	["eyJhIjoxfQ", true],
	["eyJé", false],
	["\u{1f986}", false],
];

/** The base64url each text encodes to; a lone surrogate encodes as U+FFFD. */
const ENCODED: [string, string][] = [
	["", ""],
	['{"alg":"HS256"}', "eyJhbGciOiJIUzI1NiJ9"],
	["ñandú", "w7FhbmTDug"],
	["\uD800", "77-9"],
];

/**
 * The algorithm table's entry for an `alg`.
 *
 * @param alg - The `alg` value.
 */
function algorithm(alg: string): SignatureAlgorithm {
	let found = ALGORITHMS.get(alg);
	if (!found) throw new Error(`No algorithm ${alg}`);
	return found;
}

/** A private key and its public key, or one secret for both, as each case signs with. */
interface CaseKeys {
	signing: SignatureKey;
	verifying: SignatureKey;
	webSigning: CryptoKey;
	webVerifying: CryptoKey;
}

/**
 * Generates keys for an algorithm with Web Crypto.
 *
 * @param entry - The algorithm.
 * @param extractable - Whether the keys may be exported, which decides the native path a
 *   variant takes.
 */
async function generate(entry: SignatureAlgorithm, extractable: boolean): Promise<CaseKeys> {
	if (entry.kind === "hmac") {
		let key = await crypto.subtle.generateKey(entry.key as HmacKeyGenParams, extractable, [
			"sign",
			"verify",
		]);
		return { signing: key, verifying: key, webSigning: key, webVerifying: key };
	}
	let parameters =
		entry.kind === "rsa" || entry.kind === "pss"
			? { ...entry.key, modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]) }
			: entry.key;
	let pair = (await crypto.subtle.generateKey(parameters, extractable, [
		"sign",
		"verify",
	])) as CryptoKeyPair;
	return {
		signing: pair.privateKey,
		verifying: pair.publicKey,
		webSigning: pair.privateKey,
		webVerifying: pair.publicKey,
	};
}

/**
 * Signs and verifies under one algorithm and key kind: the variant and Web Crypto each accept
 * the other's signature, a changed input fails, and a signature missing its last byte is
 * refused. The last byte is dropped because an RSA value stays the same without a leading zero.
 *
 * @param variant - The variant under test.
 * @param alg - The algorithm.
 * @param extractable - Whether the keys may be exported.
 */
async function roundTrip(
	variant: SignaturePlatform,
	alg: string,
	extractable: boolean,
): Promise<boolean[]> {
	let entry = algorithm(alg);
	let keys = await generate(entry, extractable);
	let signed = await variant.sign(entry, keys.signing, INPUT);
	let webSigned = new Uint8Array(
		await crypto.subtle.sign(entry.signing, keys.webSigning, ENCODER.encode(INPUT)),
	);
	return [
		typeof signed === "string" &&
			(await crypto.subtle.verify(
				entry.signing,
				keys.webVerifying,
				decodeBytes(signed),
				ENCODER.encode(INPUT),
			)),
		(await variant.verify(entry, keys.verifying, INPUT, webSigned)) === true,
		(await variant.verify(entry, keys.verifying, TAMPERED, webSigned)) === false,
		(await variant.verify(entry, keys.verifying, INPUT, webSigned.subarray(0, -1))) !== true,
	];
}

/** The algorithms the round trips cover: every family and hash size. */
const ROUND_TRIPS = [
	"HS256",
	"HS384",
	"HS512",
	"RS256",
	"RS512",
	"PS256",
	"PS384",
	"ES256",
	"ES384",
	"ES512",
	"EdDSA",
];

/** Every case, in a fixed order. */
export const SIGNATURE_CASES: SignatureCase[] = [
	...BYTES.map(([segment, expected]) => ({
		name: `decodes ${JSON.stringify(segment)} to bytes`,
		run: async (variant: SignaturePlatform) => {
			let bytes = variant.bytes(segment);
			return { actual: bytes ? [...bytes] : null, expected };
		},
	})),
	...TEXTS.map(([segment, expected]) => ({
		name: `decodes ${JSON.stringify(segment.slice(0, 24))} (${segment.length} characters) as UTF-8`,
		run: async (variant: SignaturePlatform) => ({
			actual: variant.text(segment) ?? null,
			expected,
		}),
	})),
	...ASCII.map(([segment, expected]) => ({
		name: `tells whether ${JSON.stringify(segment)} is ASCII`,
		run: async (variant: SignaturePlatform) => ({ actual: variant.ascii(segment), expected }),
	})),
	...ENCODED.map(([text, expected]) => ({
		name: `encodes ${JSON.stringify(text)}`,
		run: async (variant: SignaturePlatform) => ({ actual: variant.encode(text), expected }),
	})),
	{
		name: "signs the RFC-style HS256 vector with a text secret",
		run: async (variant) => ({
			actual: await variant.sign(algorithm("HS256"), "secret", INPUT),
			expected: "M11_c_Mkz5wKz70TPIkcPwzBTd5M-3ZW69WFmxuEnHk",
		}),
	},
	{
		name: "signs HS256 with secret bytes as with the same text",
		run: async (variant) => ({
			actual: await variant.sign(algorithm("HS256"), ENCODER.encode("secret"), INPUT),
			expected: "M11_c_Mkz5wKz70TPIkcPwzBTd5M-3ZW69WFmxuEnHk",
		}),
	},
	{
		name: "verifies HS256 with a text secret and refuses another secret",
		run: async (variant) => {
			let signature = decodeBytes("M11_c_Mkz5wKz70TPIkcPwzBTd5M-3ZW69WFmxuEnHk");
			return {
				actual: [
					await variant.verify(algorithm("HS256"), "secret", INPUT, signature),
					await variant.verify(algorithm("HS256"), "secreT", INPUT, signature),
				],
				expected: [true, false],
			};
		},
	},
	{
		name: "signs HS256 with a non-ASCII text secret as with its UTF-8 bytes",
		run: async (variant) => {
			let key = await crypto.subtle.importKey(
				"raw",
				ENCODER.encode("sécret 🦆"),
				{ name: "HMAC", hash: "SHA-256" },
				false,
				["sign"],
			);
			let expected = encodeBytes(
				new Uint8Array(await crypto.subtle.sign("HMAC", key, ENCODER.encode(INPUT))),
			);
			return { actual: await variant.sign(algorithm("HS256"), "sécret 🦆", INPUT), expected };
		},
	},
	...ROUND_TRIPS.flatMap((alg) =>
		[true, false].map((extractable) => ({
			name: `signs and verifies ${alg} with ${extractable ? "an extractable" : "a non-extractable"} key`,
			run: async (variant: SignaturePlatform) => ({
				actual: await roundTrip(variant, alg, extractable),
				expected: [true, true, true, true],
			}),
		})),
	),
];
