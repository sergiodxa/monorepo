/**
 * The public-key side of OpenPGP signatures: turns key material into JSON Web Keys and
 * OpenPGP's signature fields into raw signatures for Ed25519, Ed25519Legacy, ECDSA on NIST
 * curves and RSA PKCS#1 v1.5, which the runtime's native primitives then sign and verify.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { Bytes } from "@sdxc/crypto";
import type { Result } from "@sdxc/result";

import { Base64Url, concatBytes } from "@sdxc/crypto";
import { failure, isFailure, success } from "@sdxc/result";

import platform from "#platform/primitives";

import type { HashInfo } from "./algorithms.js";
import type { PublicMaterial } from "./key-packet.js";
import type { SigningMaterial } from "./platform/types.js";

import { OpenPgpError } from "./errors.js";
import { fromBigInt, padStart, Reader, toBigInt } from "./lib/bytes.js";

/** A signature's algorithm-specific fields and whether they are a native octet string. */
export interface SignatureValues {
	values: Bytes[];
	native: boolean;
}

/**
 * Base64url without padding, as JWK members are written.
 *
 * @param bytes - The octets to encode.
 */
function b64u(bytes: Uint8Array): string {
	return Base64Url.encode(bytes);
}

/**
 * `a mod m`, always non-negative.
 *
 * @param a - The dividend.
 * @param m - The modulus.
 */
function mod(a: bigint, m: bigint): bigint {
	return ((a % m) + m) % m;
}

/**
 * The modular inverse of `a` modulo `m`, by the extended Euclidean algorithm.
 *
 * @param a - The value to invert.
 * @param m - The modulus.
 */
function modInverse(a: bigint, m: bigint): bigint {
	let [oldR, r] = [mod(a, m), m];
	let [oldS, s] = [1n, 0n];
	while (r !== 0n) {
		let quotient = oldR / r;
		[oldR, r] = [r, oldR - quotient * r];
		[oldS, s] = [s, oldS - quotient * s];
	}
	return mod(oldS, m);
}

/**
 * The raw signature the platform verifies: EdDSA's and ECDSA's `r || s` with each half padded
 * to its width, and RSA's value padded to the modulus.
 *
 * @param material - The signer's public material.
 * @param values - The signature's algorithm-specific fields.
 */
function rawSignature(material: SigningMaterial, values: Bytes[]): Bytes {
	let [first = new Uint8Array(0), second = new Uint8Array(0)] = values;
	if (material.kind === "ed25519") return first;
	if (material.kind === "ed25519-legacy")
		return concatBytes(padStart(first, 32), padStart(second, 32));
	if (material.kind === "ecdsa")
		return concatBytes(padStart(first, material.size), padStart(second, material.size));
	return padStart(first, material.n.length);
}

/**
 * What a signature covers: EdDSA signs the digest itself (RFC 9580 §12.7); ECDSA and RSA sign
 * the hashed data, which the platform digests again.
 *
 * @param material - The signer's public material.
 * @param data - Everything hashed, in parts: salt, signed data and trailer.
 * @param digest - The hash of `data`.
 */
function messageOf(
	material: SigningMaterial,
	data: readonly Uint8Array[],
	digest: Bytes,
): readonly Uint8Array[] {
	return material.kind === "ed25519" || material.kind === "ed25519-legacy" ? [digest] : data;
}

/**
 * Whether the material is in the form RFC 9580 requires: a NIST curve point uncompressed
 * (`0x04`, then both coordinates at the curve's size), as every runtime imports it.
 *
 * @param material - The signer's public material.
 */
function wellFormed(material: SigningMaterial): boolean {
	if (material.kind !== "ecdsa") return true;
	return material.point.length === 1 + 2 * material.size && material.point[0] === 4;
}

/**
 * Whether the signature fields verify over the hashed data.
 *
 * @param material - The signer's public material.
 * @param hash - The signature's hash.
 * @param data - Everything hashed, in parts: salt, signed data and trailer.
 * @param digest - The hash of `data`.
 * @param values - The signature's algorithm-specific fields.
 */
export async function verifyValues(
	material: PublicMaterial,
	hash: HashInfo,
	data: readonly Uint8Array[],
	digest: Bytes,
	values: Bytes[],
): Promise<Result<boolean, OpenPgpError>> {
	let verified =
		material.kind === "other" || !wellFormed(material)
			? null
			: await platform.verify(
					material,
					hash.name,
					messageOf(material, data, digest),
					rawSignature(material, values),
				);
	if (verified === null)
		return failure(
			new OpenPgpError("unsupported", "The signing key's algorithm is not supported."),
		);
	return success(verified);
}

/**
 * The private key as a JSON Web Key, or `null` when its secret octets do not hold the fields
 * its algorithm needs.
 *
 * @param material - The key's public material.
 * @param secret - The plaintext secret octets (RFC 9580 §5.5.5).
 */
function privateJwk(material: SigningMaterial, secret: Bytes): JsonWebKey | null {
	if (material.kind === "ed25519" || material.kind === "ed25519-legacy") {
		let seed = material.kind === "ed25519" ? secret : padStart(new Reader(secret).mpi(), 32);
		return { kty: "OKP", crv: "Ed25519", d: b64u(seed), x: b64u(material.point) };
	}
	if (material.kind === "ecdsa") {
		let d = padStart(new Reader(secret).mpi(), material.size);
		let x = material.point.slice(1, 1 + material.size);
		let y = material.point.slice(1 + material.size);
		return { kty: "EC", crv: material.curve, x: b64u(x), y: b64u(y), d: b64u(d) };
	}
	let reader = new Reader(secret);
	let [d, p, q, u] = [reader.mpi(), reader.mpi(), reader.mpi(), reader.mpi()].map(toBigInt);
	if (d === undefined || p === undefined || q === undefined || u === undefined) return null;
	return {
		kty: "RSA",
		n: b64u(material.n),
		e: b64u(material.e),
		d: b64u(fromBigInt(d)),
		p: b64u(fromBigInt(q)),
		q: b64u(fromBigInt(p)),
		dp: b64u(fromBigInt(d % (q - 1n))),
		dq: b64u(fromBigInt(d % (p - 1n))),
		qi: b64u(fromBigInt(u === 0n ? modInverse(p, q) : u)),
	};
}

/**
 * Signs the hashed data and answers the signature's algorithm-specific fields.
 *
 * @param material - The signer's public material.
 * @param secret - The plaintext secret octets.
 * @param hash - The signature's hash.
 * @param data - Everything hashed, in parts: salt, signed data and trailer.
 * @param digest - The hash of `data`.
 */
export async function signValues(
	material: PublicMaterial,
	secret: Bytes,
	hash: HashInfo,
	data: readonly Uint8Array[],
	digest: Bytes,
): Promise<Result<SignatureValues, OpenPgpError>> {
	let jwk =
		material.kind === "other" || !wellFormed(material) ? null : privateJwk(material, secret);
	if (material.kind === "other" || jwk === null)
		return failure(new OpenPgpError("unsupported", "The key's algorithm cannot sign here."));
	let signed = await platform.sign(material, jwk, hash.name, messageOf(material, data, digest));
	if (isFailure(signed)) {
		return failure(
			new OpenPgpError("crypto", "The runtime refused the private key.", { cause: signed.error }),
		);
	}

	let signature = signed.data;
	if (material.kind === "ed25519") return success({ values: [signature], native: true });
	if (material.kind === "ed25519-legacy")
		return success({ values: [signature.slice(0, 32), signature.slice(32)], native: false });
	if (material.kind === "ecdsa") {
		return success({
			values: [signature.slice(0, material.size), signature.slice(material.size)],
			native: false,
		});
	}
	return success({ values: [signature], native: false });
}

/**
 * A fresh Ed25519 key pair as raw octets: the 32-octet seed and the 32-octet public key.
 */
export async function generateEd25519(): Promise<{ seed: Bytes; point: Bytes }> {
	let pair = (await crypto.subtle.generateKey("Ed25519", true, [
		"sign",
		"verify",
	])) as CryptoKeyPair;
	let point = new Uint8Array(await crypto.subtle.exportKey("raw", pair.publicKey));
	let jwk = await crypto.subtle.exportKey("jwk", pair.privateKey);
	let seed = Base64Url.decode(jwk.d ?? "");
	return { seed: seed.status === "success" ? seed.data : new Uint8Array(0), point };
}
