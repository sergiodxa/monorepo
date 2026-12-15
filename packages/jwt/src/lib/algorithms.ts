/**
 * The JWS algorithms the fast path signs and verifies, each mapped to its signature family,
 * `node:crypto` digest and Web Crypto parameters, kept apart from the signing code so the
 * per-runtime tests load the table without the runtime's primitives.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { SignatureAlgorithm } from "../platform/types.js";

/**
 * One table entry per algorithm jose verifies with a `CryptoKey` or HMAC secret; anything
 * else, such as ML-DSA, goes to jose.
 *
 * @param alg - The `alg` value.
 * @param kind - The signature family.
 * @param bits - The hash size.
 */
function entry(
	alg: string,
	kind: SignatureAlgorithm["kind"],
	bits: 256 | 384 | 512,
): SignatureAlgorithm {
	let hash = `SHA-${bits}`;
	let saltLength = bits / 8;
	let curves = { 256: "P-256", 384: "P-384", 512: "P-521" } as const;
	let shared = { alg, kind, hash: `sha${bits}` as const, saltLength };
	if (kind === "hmac") {
		return { ...shared, key: { name: "HMAC", hash }, signing: { name: "HMAC", hash } };
	}
	if (kind === "rsa") {
		let key = { name: "RSASSA-PKCS1-v1_5", hash };
		return { ...shared, key, signing: key };
	}
	if (kind === "pss") {
		return {
			...shared,
			key: { name: "RSA-PSS", hash },
			signing: { name: "RSA-PSS", hash, saltLength },
		};
	}
	if (kind === "ecdsa") {
		let key = { name: "ECDSA", namedCurve: curves[bits] };
		return { ...shared, key, signing: { name: "ECDSA", hash } };
	}
	return { ...shared, key: { name: "Ed25519" }, signing: { name: "Ed25519" } };
}

/** Every algorithm the fast path signs and verifies, by `alg`. */
export const ALGORITHMS = new Map<string, SignatureAlgorithm>(
	(
		[
			["HS256", "hmac", 256],
			["HS384", "hmac", 384],
			["HS512", "hmac", 512],
			["RS256", "rsa", 256],
			["RS384", "rsa", 384],
			["RS512", "rsa", 512],
			["PS256", "pss", 256],
			["PS384", "pss", 384],
			["PS512", "pss", 512],
			["ES256", "ecdsa", 256],
			["ES384", "ecdsa", 384],
			["ES512", "ecdsa", 512],
			["EdDSA", "eddsa", 256],
			["Ed25519", "eddsa", 256],
		] as const
	).map(([alg, kind, bits]) => [alg, entry(alg, kind, bits)]),
);
