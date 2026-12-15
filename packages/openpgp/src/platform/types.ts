/**
 * The contract every `#platform/primitives` variant meets: digests over a message given in
 * parts, and signing and verifying with the key material OpenPGP packets carry, so each
 * runtime can use its fastest native path behind one signature checked by TypeScript.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { Bytes } from "@sdxc/crypto";
import type { Result } from "@sdxc/result";

import type { HashName } from "../algorithms.js";
import type { PublicMaterial } from "../key-packet.js";

/** A digest a variant computes: the signature hashes, and SHA-1 for version 4 fingerprints. */
export type DigestName = "SHA-1" | HashName;

/** Key material a variant signs and verifies with. */
export type SigningMaterial = Exclude<PublicMaterial, { kind: "other" }>;

/** One runtime's public-key and hash primitives, answering what every other variant answers. */
export interface PrimitivesPlatform {
	/** The file the runtime resolved, which the per-variant tests assert. */
	variant: "node" | "web";
	/**
	 * The digest of the parts joined, in a fresh buffer the caller owns.
	 *
	 * @param name - The hash.
	 * @param parts - The message, in order.
	 */
	digest(name: DigestName, parts: readonly Uint8Array[]): Promise<Bytes>;
	/**
	 * Whether the signature verifies over the message: EdDSA signs its one part as is, ECDSA
	 * and RSA hash the parts with `hash`. `null` means the runtime cannot import the key.
	 *
	 * @param material - The signer's public material.
	 * @param hash - The hash ECDSA and RSA apply to the message.
	 * @param message - The signed message, in order.
	 * @param signature - The raw signature: `r || s` for EdDSA and ECDSA, the RSA value padded to the modulus.
	 */
	verify(
		material: SigningMaterial,
		hash: HashName,
		message: readonly Uint8Array[],
		signature: Uint8Array,
	): Promise<boolean | null>;
	/**
	 * The raw signature over the message, in the form `verify` reads, or the error the runtime
	 * raised importing the key or signing.
	 *
	 * @param material - The signer's public material.
	 * @param jwk - The private key as a JSON Web Key.
	 * @param hash - The hash ECDSA and RSA apply to the message.
	 * @param message - The message to sign, in order.
	 */
	sign(
		material: SigningMaterial,
		jwk: JsonWebKey,
		hash: HashName,
		message: readonly Uint8Array[],
	): Promise<Result<Bytes, Error>>;
}
