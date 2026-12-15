/**
 * The answers every `#platform/primitives` variant must give, written once and run on each
 * runtime: the threads pool, workerd, Chromium and a Bun child process. Digests and Ed25519
 * use published vectors; ECDSA and RSA keys come from Web Crypto, which every runtime has.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import { Base64Url, concatBytes, Hex } from "@sdxc/crypto";
import { unwrap } from "@sdxc/result";

import type { PrimitivesPlatform, SigningMaterial } from "./types.js";

/** One answer a variant computes, beside what it must equal. */
export interface PrimitivesCase {
	name: string;
	run: (variant: PrimitivesPlatform) => Promise<{ actual: string; expected: string }>;
}

/** "abc" in three parts, one of them empty, so a variant must join parts in order. */
const ABC = [Uint8Array.of(0x61), new Uint8Array(0), Uint8Array.of(0x62, 0x63)];

/** RFC 8032 §7.1 TEST 2: the secret seed, public key, one-octet message and signature. */
const RFC8032 = {
	seed: "4ccd089b28ff96da9db6c346ec114e0f5b8a319f35aba624da8cf6ed4fb8a6fb",
	point: "3d4017c3e843895a92b70aa74d1b7ebc9c982ccf2ec4968cc0cd55f12af4660c",
	message: "72",
	signature:
		"92a009a9f0d4cab8720e820b5f642540a2b27b5416503f8fb3762223ebdb69da085ac1e43e15996e458f3613d0f11d8c387b2eaeb4302aeeb00d291612bb0c00",
};

/**
 * Bytes from hex the case writes inline.
 *
 * @param hex - Lowercase hex.
 */
function bytes(hex: string): Uint8Array<ArrayBuffer> {
	return unwrap(Hex.decode(hex));
}

/**
 * A copy of the bytes with the last octet flipped.
 *
 * @param input - The original octets.
 */
function flipped(input: Uint8Array): Uint8Array<ArrayBuffer> {
	let copy = Uint8Array.from(input);
	copy[copy.length - 1] = (copy.at(-1) ?? 0) ^ 0x01;
	return copy;
}

/**
 * The digest case for one hash over {@link ABC}.
 *
 * @param name - The hash.
 * @param expected - The published digest of "abc".
 */
function digestCase(
	name: "SHA-1" | "SHA-256" | "SHA-384" | "SHA-512",
	expected: string,
): PrimitivesCase {
	return {
		name: `${name} over a message in parts`,
		run: async (variant) => ({ actual: Hex.encode(await variant.digest(name, ABC)), expected }),
	};
}

/** RFC 8032's key as this package's material. */
const ED25519: SigningMaterial = { kind: "ed25519", point: bytes(RFC8032.point) };

/** An ECDSA P-256 key pair from Web Crypto, as material and both JWKs. */
async function ecdsaKey(): Promise<{
	material: SigningMaterial;
	jwk: JsonWebKey;
	publicKey: CryptoKey;
	privateKey: CryptoKey;
}> {
	let pair = (await crypto.subtle.generateKey({ name: "ECDSA", namedCurve: "P-256" }, true, [
		"sign",
		"verify",
	])) as CryptoKeyPair;
	let point = new Uint8Array(await crypto.subtle.exportKey("raw", pair.publicKey));
	let jwk = await crypto.subtle.exportKey("jwk", pair.privateKey);
	let material: SigningMaterial = { kind: "ecdsa", curve: "P-256", size: 32, point };
	return { material, jwk, publicKey: pair.publicKey, privateKey: pair.privateKey };
}

/** An RSA-2048 key pair from Web Crypto bound to SHA-256, as material and both forms. */
async function rsaKey(): Promise<{
	material: SigningMaterial;
	jwk: JsonWebKey;
	privateKey: CryptoKey;
}> {
	let pair = (await crypto.subtle.generateKey(
		{
			name: "RSASSA-PKCS1-v1_5",
			modulusLength: 2048,
			publicExponent: Uint8Array.of(1, 0, 1),
			hash: "SHA-256",
		},
		true,
		["sign", "verify"],
	)) as CryptoKeyPair;
	let jwk = await crypto.subtle.exportKey("jwk", pair.privateKey);
	let n = unwrap(Base64Url.decode(jwk.n ?? ""));
	let e = unwrap(Base64Url.decode(jwk.e ?? ""));
	return { material: { kind: "rsa", n, e }, jwk, privateKey: pair.privateKey };
}

/** Every case, in the order the tests report them. */
export const PRIMITIVES_CASES: PrimitivesCase[] = [
	digestCase("SHA-1", "a9993e364706816aba3e25717850c26c9cd0d89d"),
	digestCase("SHA-256", "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad"),
	digestCase(
		"SHA-384",
		"cb00753f45a35e8bb5a03d699ac65007272c32ab0eded1631a8b605a43ff5bed8086072ba1e7cc2358baeca134c825a7",
	),
	digestCase(
		"SHA-512",
		"ddaf35a193617abacc417349ae20413112e6fa4e89a97ea20a9eeee64b55d39a2192992a274fc1a836ba3c23a3feebbd454d4423643ce80e2a9ac94fa54ca49f",
	),
	{
		name: "an Ed25519 signature equals RFC 8032's",
		run: async (variant) => {
			let jwk = {
				kty: "OKP",
				crv: "Ed25519",
				d: Base64Url.encode(bytes(RFC8032.seed)),
				x: Base64Url.encode(bytes(RFC8032.point)),
			};
			let signed = unwrap(await variant.sign(ED25519, jwk, "SHA-512", [bytes(RFC8032.message)]));
			return { actual: Hex.encode(signed), expected: RFC8032.signature };
		},
	},
	{
		name: "RFC 8032's Ed25519 signature verifies, and fails once altered",
		run: async (variant) => {
			let message = [bytes(RFC8032.message)];
			let signature = bytes(RFC8032.signature);
			let legacy: SigningMaterial = { kind: "ed25519-legacy", point: bytes(RFC8032.point) };
			let answers = [
				await variant.verify(ED25519, "SHA-512", message, signature),
				await variant.verify(legacy, "SHA-512", message, signature),
				await variant.verify(ED25519, "SHA-512", message, flipped(signature)),
				await variant.verify(ED25519, "SHA-512", [Uint8Array.of(0x73)], signature),
				await variant.verify(ED25519, "SHA-512", message, signature.subarray(1)),
			];
			return { actual: JSON.stringify(answers), expected: "[true,true,false,false,false]" };
		},
	},
	{
		name: "an Ed25519 point that is not 32 octets cannot be imported",
		run: async (variant) => {
			let short: SigningMaterial = { kind: "ed25519", point: bytes(RFC8032.point).subarray(1) };
			let answer = await variant.verify(
				short,
				"SHA-512",
				[bytes(RFC8032.message)],
				bytes(RFC8032.signature),
			);
			return { actual: String(answer), expected: "null" };
		},
	},
	{
		name: "ECDSA P-256 signatures verify across Web Crypto and the variant",
		run: async (variant) => {
			let key = await ecdsaKey();
			let parts = [Uint8Array.of(1, 2), Uint8Array.of(3), new Uint8Array(200).fill(7)];
			let joined = concatBytes(...parts);
			let ours = unwrap(await variant.sign(key.material, key.jwk, "SHA-384", parts));
			let theirs = new Uint8Array(
				await crypto.subtle.sign({ name: "ECDSA", hash: "SHA-384" }, key.privateKey, joined),
			);
			let answers = [
				ours.length,
				await crypto.subtle.verify({ name: "ECDSA", hash: "SHA-384" }, key.publicKey, ours, joined),
				await variant.verify(key.material, "SHA-384", parts, theirs),
				await variant.verify(key.material, "SHA-384", parts, flipped(theirs)),
				await variant.verify(key.material, "SHA-256", parts, theirs),
			];
			return { actual: JSON.stringify(answers), expected: "[64,true,true,false,false]" };
		},
	},
	{
		name: "RSA PKCS#1 v1.5 signatures equal Web Crypto's and verify",
		run: async (variant) => {
			let key = await rsaKey();
			let parts = [Uint8Array.of(9), new Uint8Array(300).fill(1), Uint8Array.of(4, 4)];
			let joined = concatBytes(...parts);
			let ours = unwrap(await variant.sign(key.material, key.jwk, "SHA-256", parts));
			let theirs = new Uint8Array(
				await crypto.subtle.sign("RSASSA-PKCS1-v1_5", key.privateKey, joined),
			);
			let answers = [
				Hex.encode(ours) === Hex.encode(theirs),
				await variant.verify(key.material, "SHA-256", parts, theirs),
				await variant.verify(key.material, "SHA-512", parts, theirs),
				await variant.verify(key.material, "SHA-256", parts, flipped(theirs)),
				await variant.verify(key.material, "SHA-256", parts.slice(1), theirs),
			];
			return { actual: JSON.stringify(answers), expected: "[true,true,false,false,false]" };
		},
	},
	{
		name: "a private key the runtime refuses fails the signature",
		run: async (variant) => {
			let jwk = {
				kty: "OKP",
				crv: "Ed25519",
				d: "AAAA",
				x: Base64Url.encode(bytes(RFC8032.point)),
			};
			let signed = await variant.sign(ED25519, jwk, "SHA-512", [bytes(RFC8032.message)]);
			return { actual: signed.status, expected: "failure" };
		},
	},
];
