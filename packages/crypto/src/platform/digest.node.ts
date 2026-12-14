/**
 * MD5, SHA-1 and SHA-256 and their HMACs through `node:crypto`, the variant Node and Bun
 * resolve: their native, synchronous `createHash` and `createHmac` answer the same bytes as
 * the portable variant, many times faster on anything past a few hundred bytes.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import { createHash, createHmac } from "node:crypto";

import type { DigestPlatform } from "./types.js";

/** The runtime's native digests; each answer is copied out of Node's pooled `Buffer`. */
export default {
	variant: "node",
	digest: (algorithm, message) => new Uint8Array(createHash(algorithm).update(message).digest()),
	hmac: (algorithm, key, message) =>
		new Uint8Array(createHmac(algorithm, key).update(message).digest()),
} satisfies DigestPlatform;
