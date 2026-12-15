/**
 * Digests, signing and verifying through Web Crypto, the variant browsers, workerd and any
 * runtime without `node:crypto` resolve. A message in parts is joined before Web Crypto
 * hashes it, since `crypto.subtle` takes one buffer.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { Bytes } from "@sdxc/crypto";

import { Base64Url, concatBytes } from "@sdxc/crypto";
import { wrap } from "@sdxc/result";

import type { HashName } from "../algorithms.js";

import type { PrimitivesPlatform, SigningMaterial } from "./types.js";

/**
 * The Web Crypto algorithm that signs and verifies with the material.
 *
 * @param material - The key material.
 * @param hash - The hash ECDSA and RSA apply.
 */
function algorithmOf(material: SigningMaterial, hash: HashName): AlgorithmIdentifier | EcdsaParams {
	if (material.kind === "ecdsa") return { name: "ECDSA", hash };
	if (material.kind === "rsa") return "RSASSA-PKCS1-v1_5";
	return "Ed25519";
}

/**
 * The Web Crypto parameters that import a key of the material's kind.
 *
 * @param material - The key material.
 * @param hash - The hash an RSA key binds at import.
 */
function importParameters(
	material: SigningMaterial,
	hash: HashName,
): AlgorithmIdentifier | EcKeyImportParams | RsaHashedImportParams {
	if (material.kind === "ecdsa") return { name: "ECDSA", namedCurve: material.curve };
	if (material.kind === "rsa") return { name: "RSASSA-PKCS1-v1_5", hash };
	return "Ed25519";
}

/**
 * Imports the material's public key for verifying.
 *
 * @param material - The key material.
 * @param hash - The hash an RSA key binds at import.
 */
async function importPublic(material: SigningMaterial, hash: HashName): Promise<CryptoKey> {
	if (material.kind === "rsa") {
		let jwk = { kty: "RSA", n: Base64Url.encode(material.n), e: Base64Url.encode(material.e) };
		return await crypto.subtle.importKey("jwk", jwk, importParameters(material, hash), false, [
			"verify",
		]);
	}
	return await crypto.subtle.importKey(
		"raw",
		material.point,
		importParameters(material, hash),
		false,
		["verify"],
	);
}

/**
 * The parts as one buffer Web Crypto accepts.
 *
 * @param parts - The message, in order.
 */
function joined(parts: readonly Uint8Array[]): Bytes {
	return concatBytes(...parts);
}

/** Web Crypto's primitives; each answer is a fresh buffer the caller owns. */
export default {
	variant: "web",
	digest: async (name, parts) => new Uint8Array(await crypto.subtle.digest(name, joined(parts))),
	verify: async (material, hash, message, signature) => {
		let key = await importPublic(material, hash).catch(() => null);
		if (key === null) return null;
		return await crypto.subtle
			.verify(algorithmOf(material, hash), key, Uint8Array.from(signature), joined(message))
			.catch(() => false);
	},
	sign: async (material, jwk, hash, message) =>
		await wrap(async () => {
			let key = await crypto.subtle.importKey("jwk", jwk, importParameters(material, hash), false, [
				"sign",
			]);
			return new Uint8Array(
				await crypto.subtle.sign(algorithmOf(material, hash), key, joined(message)),
			);
		}),
} satisfies PrimitivesPlatform;
