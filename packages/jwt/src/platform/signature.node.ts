import { Buffer } from "node:buffer";
import {
	constants,
	createHmac,
	createPrivateKey,
	createSecretKey,
	KeyObject as NodeKeyObject,
	sign,
	timingSafeEqual,
	verify,
} from "node:crypto";

import type { SignatureAlgorithm, SignatureKey, SignaturePlatform } from "./types.js";

import { webBytes, webSign, webVerify } from "./signature.web.js";

/**
 * Signing and verifying through `node:crypto`, the variant Node and Bun resolve: its
 * synchronous calls skip the thread-pool round trip Web Crypto takes per operation, and each
 * `CryptoKey` converts to a key object once, so a key that verifies every request costs one
 * conversion.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { Hmac, KeyObject } from "node:crypto";

/** Reads a segment whose bytes are not all ASCII, refusing malformed UTF-8. */
const STRICT_DECODER = new TextDecoder("utf-8", { fatal: true });

/**
 * Whether every character is ASCII: only then is the text's UTF-8 length its length, and
 * `node:buffer` measures it natively.
 *
 * @param text - Any text.
 */
function isAscii(text: string): boolean {
	return Buffer.byteLength(text, "utf8") === text.length;
}

/**
 * The segment length from which V8's native base64 decoder overtakes `atob`: its fixed call
 * cost is about two `atob` calls on a short segment, and it decodes a long one faster.
 */
const NATIVE_DECODE_LENGTH = 128;

/** How many text secrets keep their key object between calls. */
const SECRET_CACHE_SIZE = 16;

/** The key object for each text secret recently used, so a secret is keyed once. */
const SECRETS = new Map<string, KeyObject>();

/**
 * The key object for a text secret, keyed with its UTF-8 bytes.
 *
 * @param secret - The secret.
 */
function secretKey(secret: string): KeyObject {
	let cached = SECRETS.get(secret);
	if (cached) return cached;
	let created = createSecretKey(Buffer.from(secret, "utf8"));
	if (SECRETS.size >= SECRET_CACHE_SIZE) SECRETS.delete(SECRETS.keys().next().value as string);
	SECRETS.set(secret, created);
	return created;
}

/**
 * A segment's bytes as a binary string through `atob`, which V8 runs faster than the native
 * base64 decoder; `atob` accepts what `Uint8Array.fromBase64` accepts once `+` and `/` are
 * refused, since both skip ASCII whitespace and allow padding.
 *
 * @param segment - The encoded segment.
 */
function binary(segment: string): string | undefined {
	if (segment.includes("+") || segment.includes("/")) return undefined;
	try {
		return atob(segment.replaceAll("-", "+").replaceAll("_", "/"));
	} catch {
		return undefined;
	}
}

/** Each `CryptoKey` converted to the key object `node:crypto` signs and verifies with. */
const KEY_OBJECTS = new WeakMap<CryptoKey, KeyObject>();

/** The PEM each remembered private key was imported from, until its first signature. */
const PEMS = new WeakMap<CryptoKey, string>();

/**
 * The key object for a `CryptoKey`, converted once. A non-extractable key converts only from
 * the PEM it was imported from, since `node:crypto` deprecates converting one directly.
 *
 * @param key - The key.
 * @returns The key object, or `undefined` when the key cannot be converted.
 */
function keyObject(key: CryptoKey): KeyObject | undefined {
	let cached = KEY_OBJECTS.get(key);
	if (cached) return cached;

	let pem = PEMS.get(key);
	let converted: KeyObject | undefined;
	if (key.extractable) converted = NodeKeyObject.from(key);
	else if (pem !== undefined) converted = createPrivateKey(pem);
	if (!converted) return undefined;

	PEMS.delete(key);
	KEY_OBJECTS.set(key, converted);
	return converted;
}

/**
 * The signing options `node:crypto` takes for an asymmetric key.
 *
 * @param algorithm - The algorithm.
 * @param key - The key object.
 */
function options(algorithm: SignatureAlgorithm, key: KeyObject) {
	if (algorithm.kind === "ecdsa") return { key, dsaEncoding: "ieee-p1363" as const };
	if (algorithm.kind === "pss") {
		return { key, padding: constants.RSA_PKCS1_PSS_PADDING, saltLength: algorithm.saltLength };
	}
	return key;
}

/**
 * The HMAC of the signing input, or `undefined` when the secret is a key `node:crypto`
 * cannot take.
 *
 * @param algorithm - The algorithm.
 * @param key - The secret.
 * @param input - The signing input.
 */
function hmac(algorithm: SignatureAlgorithm, key: SignatureKey, input: string): Hmac | undefined {
	let secret: KeyObject | Uint8Array | undefined;
	if (typeof key === "string") secret = secretKey(key);
	else if (key instanceof Uint8Array) secret = key;
	else secret = keyObject(key);
	if (!secret) return undefined;
	return createHmac(algorithm.hash, secret).update(input, "latin1");
}

export default {
	variant: "node",
	verify: (algorithm, key, input, signature) => {
		try {
			if (algorithm.kind === "hmac") {
				let mac = hmac(algorithm, key, input)?.digest();
				if (!mac) return webVerify(algorithm, key, input, signature);
				return mac.length === signature.length && timingSafeEqual(mac, signature);
			}
			let object =
				typeof key === "object" && !(key instanceof Uint8Array) ? keyObject(key) : undefined;
			if (!object) return webVerify(algorithm, key, input, signature);
			let data = Buffer.from(input, "latin1");
			let digest = algorithm.kind === "eddsa" ? null : algorithm.hash;
			return verify(digest, data, options(algorithm, object), signature);
		} catch {
			return null;
		}
	},
	sign: (algorithm, key, input) => {
		try {
			if (algorithm.kind === "hmac") {
				let mac = hmac(algorithm, key, input);
				return mac ? mac.digest("base64url") : webSign(algorithm, key, input);
			}
			let object =
				typeof key === "object" && !(key instanceof Uint8Array) ? keyObject(key) : undefined;
			if (!object) return webSign(algorithm, key, input);
			let digest = algorithm.kind === "eddsa" ? null : algorithm.hash;
			let data = Buffer.from(input, "latin1");
			return sign(digest, data, options(algorithm, object)).toString("base64url");
		} catch {
			return null;
		}
	},
	ascii: isAscii,
	bytes: (segment) => {
		if (segment.length >= NATIVE_DECODE_LENGTH) return webBytes(segment);
		let decoded = binary(segment);
		return decoded === undefined ? undefined : Buffer.from(decoded, "latin1");
	},
	text: (segment) => {
		let decoded = binary(segment);
		if (decoded === undefined || isAscii(decoded)) return decoded;
		try {
			return STRICT_DECODER.decode(Buffer.from(decoded, "latin1"));
		} catch {
			return undefined;
		}
	},
	encode: (text) => Buffer.from(text, "utf8").toString("base64url"),
	remember: (key, pem) => {
		if (!key.extractable && !KEY_OBJECTS.has(key)) PEMS.set(key, pem);
	},
} satisfies SignaturePlatform;
