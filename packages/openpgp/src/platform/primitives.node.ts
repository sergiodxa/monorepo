import {
	createHash,
	createPrivateKey,
	createPublicKey,
	createSign,
	createVerify,
	sign,
	verify,
} from "node:crypto";

import { Base64Url } from "@sdxc/crypto";
import { wrap } from "@sdxc/result";

import type { HashName } from "../algorithms.js";

import type { DigestName, PrimitivesPlatform, SigningMaterial } from "./types.js";

/**
 * Digests, signing and verifying through `node:crypto`, the variant Node and Bun resolve:
 * its synchronous calls skip the thread-pool round trip Web Crypto takes per operation, and a
 * hash takes a message in parts, so a large signed file is never joined into one copy.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { KeyObject } from "node:crypto";

/** `node:crypto`'s name for each hash. */
const NODE_HASHES: Record<DigestName, string> = {
	"SHA-1": "sha1",
	"SHA-256": "sha256",
	"SHA-384": "sha384",
	"SHA-512": "sha512",
};

/**
 * The material's public key as a JSON Web Key; a NIST curve point arrives uncompressed.
 *
 * @param material - The key material.
 */
function publicJwk(material: SigningMaterial): JsonWebKey {
	if (material.kind === "rsa")
		return { kty: "RSA", n: Base64Url.encode(material.n), e: Base64Url.encode(material.e) };
	if (material.kind === "ecdsa") {
		let { point, size } = material;
		let x = Base64Url.encode(point.subarray(1, 1 + size));
		let y = Base64Url.encode(point.subarray(1 + size));
		return { kty: "EC", crv: material.curve, x, y };
	}
	return { kty: "OKP", crv: "Ed25519", x: Base64Url.encode(material.point) };
}

/**
 * Whether the signature verifies with an imported public key.
 *
 * @param key - The public key.
 * @param material - The key material, which says how it signs.
 * @param hash - The hash ECDSA and RSA apply.
 * @param message - The signed message, in order.
 * @param signature - The raw signature.
 */
function verifyWith(
	key: KeyObject,
	material: SigningMaterial,
	hash: HashName,
	message: readonly Uint8Array[],
	signature: Uint8Array,
): boolean {
	if (material.kind === "ed25519" || material.kind === "ed25519-legacy")
		return verify(null, message[0] ?? new Uint8Array(0), key, signature);
	let verifier = createVerify(NODE_HASHES[hash]);
	for (let part of message) verifier.update(part);
	if (material.kind === "ecdsa")
		return verifier.verify({ key, dsaEncoding: "ieee-p1363" }, signature);
	return verifier.verify(key, signature);
}

/**
 * The raw signature an imported private key makes over the message.
 *
 * @param key - The private key.
 * @param material - The key material, which says how it signs.
 * @param hash - The hash ECDSA and RSA apply.
 * @param message - The message to sign, in order.
 */
function signWith(
	key: KeyObject,
	material: SigningMaterial,
	hash: HashName,
	message: readonly Uint8Array[],
): Uint8Array<ArrayBuffer> {
	if (material.kind === "ed25519" || material.kind === "ed25519-legacy")
		return new Uint8Array(sign(null, message[0] ?? new Uint8Array(0), key));
	let signer = createSign(NODE_HASHES[hash]);
	for (let part of message) signer.update(part);
	if (material.kind === "ecdsa")
		return new Uint8Array(signer.sign({ key, dsaEncoding: "ieee-p1363" }));
	return new Uint8Array(signer.sign(key));
}

/** The runtime's native primitives; every answer is copied out of Node's pooled `Buffer`. */
export default {
	variant: "node",
	digest: async (name, parts) => {
		let hash = createHash(NODE_HASHES[name]);
		for (let part of parts) hash.update(part);
		return new Uint8Array(hash.digest());
	},
	verify: async (material, hash, message, signature) => {
		let key = wrap(() => createPublicKey({ key: publicJwk(material), format: "jwk" }));
		if (key.status === "failure") return null;
		let verified = wrap(() => verifyWith(key.data, material, hash, message, signature));
		return verified.status === "success" && verified.data;
	},
	sign: async (material, jwk, hash, message) =>
		wrap(() => signWith(createPrivateKey({ key: jwk, format: "jwk" }), material, hash, message)),
} satisfies PrimitivesPlatform;
