/**
 * MD5, SHA-1 and SHA-256 and their HMACs, computed synchronously for code that cannot
 * await, such as a template filter, and for the legacy digests Web Crypto leaves out.
 * Node and Bun compute them natively; Workers and browsers in plain TypeScript.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import platform from "#platform/digest";

import type { BinaryLike, Bytes } from "./lib/bytes.js";
import type { DigestAlgorithm } from "./platform/types.js";

import { toBytes } from "./lib/bytes.js";

/** A digest this module computes synchronously. */
export type SyncAlgorithm = DigestAlgorithm;

/**
 * Hashes a payload with MD5. It is broken for security; use it only where a format
 * names it, such as a checksum or a cache key another system computes the same way.
 *
 * @param data - Text (read as UTF-8) or bytes to digest
 * @returns The 16 digest bytes
 * @example Hex.encode(md5("")) // "d41d8cd98f00b204e9800998ecf8427e"
 */
export function md5(data: BinaryLike): Bytes {
	return platform.digest("md5", toBytes(data));
}

/**
 * Hashes a payload with SHA-1, which is broken for signatures and still named by
 * formats such as Git object ids and older webhooks.
 *
 * @param data - Text (read as UTF-8) or bytes to digest
 * @returns The 20 digest bytes
 */
export function sha1(data: BinaryLike): Bytes {
	return platform.digest("sha1", toBytes(data));
}

/**
 * Hashes a payload with SHA-256 and returns the bytes at once; the root entry's
 * `sha256` gives the same digest through Web Crypto.
 *
 * @param data - Text (read as UTF-8) or bytes to digest
 * @returns The 32 digest bytes
 */
export function sha256(data: BinaryLike): Bytes {
	return platform.digest("sha256", toBytes(data));
}

/**
 * Signs a payload with HMAC over one of the synchronous digests, as RFC 2104 defines
 * it; a key longer than the digest's block is hashed first.
 *
 * @param algorithm - The digest the HMAC runs over
 * @param key - Text (read as UTF-8) or bytes
 * @param data - Text (read as UTF-8) or bytes to sign
 * @returns The signature bytes
 * @example Hex.encode(hmac("sha256", secret, body))
 */
export function hmac(algorithm: SyncAlgorithm, key: BinaryLike, data: BinaryLike): Bytes {
	return platform.hmac(algorithm, toBytes(key), toBytes(data));
}
