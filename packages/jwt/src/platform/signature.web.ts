/**
 * Signing and verifying through Web Crypto, the portable variant browsers, workerd and any
 * runtime without `node:crypto` resolve: the same calls jose makes, so its answers match
 * jose's on every runtime.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { SignatureAlgorithm, SignatureKey, SignaturePlatform } from "./types.js";

/** Encodes the ASCII signing input and every serialized segment. */
const ENCODER = new TextEncoder();

/** Reads every decoded segment, refusing malformed UTF-8. */
const STRICT_DECODER = new TextDecoder("utf-8", { fatal: true });

/** Bytes per `String.fromCharCode` call where `Uint8Array.prototype.toBase64` is missing. */
const CHUNK_SIZE = 32_768;

/**
 * Bytes as unpadded base64url, through the native encoder where the runtime has one.
 *
 * @param bytes - What to encode.
 */
export function base64url(bytes: Uint8Array): string {
	if (typeof bytes.toBase64 === "function") {
		return bytes.toBase64({ alphabet: "base64url", omitPadding: true });
	}
	let chunks: string[] = [];
	for (let index = 0; index < bytes.length; index += CHUNK_SIZE) {
		chunks.push(String.fromCharCode(...bytes.subarray(index, index + CHUNK_SIZE)));
	}
	return btoa(chunks.join("")).replaceAll("=", "").replaceAll("+", "-").replaceAll("/", "_");
}

/**
 * Decodes base64url through the native decoder, or through `atob` where the runtime lacks one,
 * which accepts the same segments once `+` and `/` are refused.
 *
 * @param segment - The encoded segment.
 */
export function webBytes(segment: string): Uint8Array | undefined {
	try {
		if (typeof Uint8Array.fromBase64 === "function") {
			return Uint8Array.fromBase64(segment, { alphabet: "base64url" });
		}
		if (segment.includes("+") || segment.includes("/")) return undefined;
		let binary = atob(segment.replaceAll("-", "+").replaceAll("_", "/"));
		let bytes = new Uint8Array(binary.length);
		for (let index = 0; index < binary.length; index++) bytes[index] = binary.charCodeAt(index);
		return bytes;
	} catch {
		return undefined;
	}
}

/**
 * Whether every character is ASCII.
 *
 * @param segment - The segment.
 */
export function webAscii(segment: string): boolean {
	for (let index = 0; index < segment.length; index++) {
		if (segment.charCodeAt(index) > 0x7f) return false;
	}
	return true;
}

/**
 * Decodes a base64url segment as strict UTF-8.
 *
 * @param segment - The encoded segment.
 */
export function webText(segment: string): string | undefined {
	let bytes = webBytes(segment);
	if (!bytes) return undefined;
	try {
		return STRICT_DECODER.decode(bytes);
	} catch {
		return undefined;
	}
}

/**
 * The key as a `CryptoKey`, importing an HMAC secret for the one call as jose does.
 *
 * @param algorithm - The algorithm.
 * @param key - The key or secret.
 * @param usage - What the key is for.
 */
async function cryptoKey(
	algorithm: SignatureAlgorithm,
	key: SignatureKey,
	usage: KeyUsage,
): Promise<CryptoKey> {
	let material = typeof key === "string" ? ENCODER.encode(key) : key;
	if (!(material instanceof Uint8Array)) return material;
	let bytes = material as Uint8Array<ArrayBuffer>;
	return await crypto.subtle.importKey("raw", bytes, algorithm.key, false, [usage]);
}

/**
 * Verifies with Web Crypto, answering `null` where it throws.
 *
 * @param algorithm - The algorithm.
 * @param key - The key or secret.
 * @param input - The signing input.
 * @param signature - The decoded signature.
 */
export async function webVerify(
	algorithm: SignatureAlgorithm,
	key: SignatureKey,
	input: string,
	signature: Uint8Array,
): Promise<boolean | null> {
	try {
		let verifier = await cryptoKey(algorithm, key, "verify");
		return await crypto.subtle.verify(
			algorithm.signing,
			verifier,
			signature as Uint8Array<ArrayBuffer>,
			ENCODER.encode(input),
		);
	} catch {
		return null;
	}
}

/**
 * Signs with Web Crypto, answering `null` where it throws.
 *
 * @param algorithm - The algorithm.
 * @param key - The key or secret.
 * @param input - The signing input.
 */
export async function webSign(
	algorithm: SignatureAlgorithm,
	key: SignatureKey,
	input: string,
): Promise<string | null> {
	try {
		let signer = await cryptoKey(algorithm, key, "sign");
		let signature = await crypto.subtle.sign(algorithm.signing, signer, ENCODER.encode(input));
		return base64url(new Uint8Array(signature));
	} catch {
		return null;
	}
}

export default {
	variant: "web",
	verify: webVerify,
	sign: webSign,
	ascii: webAscii,
	bytes: webBytes,
	text: webText,
	encode: (text) => base64url(ENCODER.encode(text)),
	remember: (_key: CryptoKey, _pem: string) => undefined,
} satisfies SignaturePlatform;
