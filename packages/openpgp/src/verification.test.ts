/**
 * Tests that hold every verification outcome: tampered signatures and data, unknown and
 * expired signers, revoked and unbound subkeys, malformed packets, and certificates whose
 * self-signatures were altered, checked again after the same certificate verified once.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { Result } from "@sdxc/result";

import { concatBytes } from "@sdxc/crypto";
import { unwrap } from "@sdxc/result";
import { describe, expect, test } from "vitest";

import type { OpenPgpError } from "./errors.js";
import type { KeyPacket, SecretKeyPacket } from "./key-packet.js";
import type { KeyParts } from "./keys.js";
import type { Signer } from "./signature-engine.js";
import type { SignaturePacket, Subpacket } from "./signature-packet.js";

import { HASHES, KEY_FLAG, PACKET_TYPE, SIGNATURE_TYPE, SUBPACKET } from "./algorithms.js";
import { webCryptoKey } from "./fixtures/keys.js";
import { u32, utf8 } from "./lib/bytes.js";
import { writePacket } from "./packets.js";
import { createSignature, keyHashInput, subpacket, userIdHashInput } from "./signature-engine.js";
import { readSignaturePacket } from "./signature-packet.js";

import {
	generateKey,
	PrivateKey,
	PublicKey,
	signCleartext,
	signDetached,
	verifyCleartext,
	verifyDetached,
	verifyKey,
} from "./index.js";

/** The data every detached signature here covers. */
const DATA = utf8("release-1.0.0.tar.gz contents\n");

/**
 * The error code and message a verification failed with, or `"ok"`.
 *
 * @param result - A verification result.
 */
function outcome(result: Result<unknown, OpenPgpError>): string {
	return result.status === "success" ? "ok" : `${result.error.code}: ${result.error.message}`;
}

/**
 * The signer for a key's primary key.
 *
 * @param key - An unlocked private key.
 */
function primarySigner(key: PrivateKey): Signer {
	let primary = key.parts.primary as SecretKeyPacket;
	if (primary.secret === null) throw new Error("The key is locked.");
	return { key: primary, secret: primary.secret };
}

/**
 * A signature packet made by the signer.
 *
 * @param signer - The signing key.
 * @param type - The signature type.
 * @param data - The signed data.
 * @param options - Extra hashed subpackets and the creation time.
 * @param options.subpackets - Hashed subpackets after the creation time.
 * @param options.created - The creation time.
 */
async function signature(
	signer: Signer,
	type: number,
	data: Uint8Array,
	options: { subpackets?: Subpacket[]; created?: Date } = {},
): Promise<SignaturePacket> {
	let created = options.created ?? new Date(Math.floor(Date.now() / 1000) * 1000);
	let body = unwrap(
		await createSignature(signer, type, Uint8Array.from(data), {
			hash: HASHES["SHA-512"],
			created,
			subpackets: options.subpackets,
		}),
	);
	return unwrap(readSignaturePacket(body));
}

/** How a test subkey is bound. */
interface SubkeyOptions {
	/** Whether the binding embeds the subkey's back-signature. */
	back?: boolean;
	/** Whether the primary key also revoked the subkey. */
	revoked?: boolean;
	/** Seconds after its creation the binding says the subkey expires. */
	expiresAfter?: number;
	/** When the subkey was made. */
	created?: Date;
}

/**
 * A version 6 private key with a signing subkey bound as the options say.
 *
 * @param options - How the subkey is bound.
 */
async function keyWithSubkey(
	options: SubkeyOptions = {},
): Promise<{ key: PrivateKey; subkey: Signer }> {
	let created = options.created ?? new Date(Math.floor(Date.now() / 1000 - 3600) * 1000);
	let key = unwrap(await generateKey({ userId: "Alice <alice@example.com>", date: created }));
	let subkey = primarySigner(unwrap(await generateKey({ date: created })));
	let primary = primarySigner(key);
	let data = concatBytes(keyHashInput(primary.key), keyHashInput(subkey.key));

	let subpackets = [subpacket(SUBPACKET.keyFlags, Uint8Array.of(KEY_FLAG.sign), true)];
	if (options.expiresAfter !== undefined)
		subpackets.push(subpacket(SUBPACKET.keyExpirationTime, u32(options.expiresAfter)));
	if (options.back !== false) {
		let back = await signature(subkey, SIGNATURE_TYPE.primaryKeyBinding, data, { created });
		subpackets.push(subpacket(SUBPACKET.embeddedSignature, back.body));
	}
	let signatures = [
		await signature(primary, SIGNATURE_TYPE.subkeyBinding, data, { subpackets, created }),
	];
	if (options.revoked)
		signatures.push(await signature(primary, SIGNATURE_TYPE.subkeyRevocation, data));
	let parts: KeyParts<KeyPacket | SecretKeyPacket> = {
		...key.parts,
		subkeys: [{ key: subkey.key, signatures }],
	};
	return { key: new PrivateKey(parts), subkey };
}

/**
 * A binary detached signature made directly by a key packet, bypassing signer selection.
 *
 * @param signer - The signing key.
 * @param options - Extra hashed subpackets and the creation time.
 * @param options.subpackets - Hashed subpackets after the creation time.
 * @param options.created - The creation time.
 */
async function detachedBy(
	signer: Signer,
	options: { subpackets?: Subpacket[]; created?: Date } = {},
): Promise<Uint8Array> {
	let packet = await signature(signer, SIGNATURE_TYPE.binary, DATA, options);
	return writePacket(PACKET_TYPE.signature, packet.body);
}

/**
 * A copy of the bytes with one octet flipped.
 *
 * @param bytes - The original octets.
 * @param index - The octet to flip; negative counts from the end.
 */
function flip(bytes: Uint8Array, index: number): Uint8Array<ArrayBuffer> {
	let copy = Uint8Array.from(bytes);
	let at = index < 0 ? copy.length + index : index;
	copy[at] = (copy[at] ?? 0) ^ 0x01;
	return copy;
}

describe("verification outcomes", () => {
	test("tampered signatures and data", async () => {
		let key = unwrap(await generateKey({ userId: "Alice <alice@example.com>" }));
		let signed = unwrap(await signDetached(DATA, key));
		let certificate = key.publicKey;
		expect(outcome(await verifyDetached(DATA, signed.binary, certificate))).toBe("ok");
		expect(outcome(await verifyDetached(flip(DATA, 3), signed.binary, certificate))).toBe(
			"invalid-signature: The signed hash does not match.",
		);
		expect(outcome(await verifyDetached(DATA, flip(signed.binary, -1), certificate))).toBe(
			"invalid-signature: The signature does not verify with the key.",
		);
		let left16 = signed.binary.length - 64 - 1 - 32 - 2;
		expect(outcome(await verifyDetached(DATA, flip(signed.binary, left16), certificate))).toBe(
			"invalid-signature: The signed hash does not match.",
		);
		let v4 = unwrap(await generateKey({ version: 4, userId: "Bob <bob@example.com>" }));
		let legacy = unwrap(await signDetached(DATA, v4));
		expect(outcome(await verifyDetached(DATA, flip(legacy.binary, -3), v4.publicKey))).toBe(
			"invalid-signature: The signature does not verify with the key.",
		);
		let text = unwrap(await signCleartext("Contact: mailto:a@example.com\n", key));
		expect(
			outcome(await verifyCleartext(text.replace("mailto:a@", "mailto:b@"), certificate)),
		).toBe("invalid-signature: The signed hash does not match.");
	});

	test("unknown signers, expired signatures and malformed packets", async () => {
		let key = unwrap(await generateKey({ userId: "Alice <alice@example.com>" }));
		let other = unwrap(await generateKey({ userId: "Mallory <mallory@example.com>" }));
		let signed = unwrap(await signDetached(DATA, key));
		expect(outcome(await verifyDetached(DATA, signed.binary, other.publicKey))).toBe(
			"unknown-signer: None of the given keys made the signature.",
		);
		let expired = await detachedBy(primarySigner(key), {
			created: new Date(Math.floor(Date.now() / 1000 - 100) * 1000),
			subpackets: [subpacket(SUBPACKET.expirationTime, u32(10))],
		});
		expect(outcome(await verifyDetached(DATA, expired, key.publicKey))).toBe(
			"invalid-signature: The signature has expired.",
		);
		expect(outcome(await verifyDetached(DATA, signed.binary.slice(0, -5), key.publicKey))).toBe(
			"malformed: A type 2 packet runs past the end of the data.",
		);
		expect(outcome(await verifyDetached(DATA, Uint8Array.of(0x00, 0x01), key.publicKey))).toBe(
			"malformed: Octet 0 is not a packet header.",
		);
		expect(
			outcome(
				await verifyDetached(DATA, writePacket(PACKET_TYPE.userId, utf8("x")), key.publicKey),
			),
		).toBe("no-signature: No signature this package can read was found.");
		expect(outcome(await verifyDetached(DATA, "not armor", key.publicKey))).toBe(
			"malformed: No armor header line.",
		);
	});

	test("expired, revoked and unbound signing subkeys", async () => {
		let bound = await keyWithSubkey();
		expect(
			outcome(await verifyDetached(DATA, await detachedBy(bound.subkey), bound.key.publicKey)),
		).toBe("ok");
		expect(unwrap(await signDetached(DATA, bound.key)).binary).toBeInstanceOf(Uint8Array);

		let revoked = await keyWithSubkey({ revoked: true });
		expect(
			outcome(await verifyDetached(DATA, await detachedBy(revoked.subkey), revoked.key.publicKey)),
		).toBe("invalid-signature: The signing subkey is revoked.");

		let unbound = await keyWithSubkey({ back: false });
		expect(
			outcome(await verifyDetached(DATA, await detachedBy(unbound.subkey), unbound.key.publicKey)),
		).toBe("invalid-signature: The signing key is not allowed to sign data.");

		let expiring = await keyWithSubkey({ expiresAfter: 60 });
		expect(
			outcome(
				await verifyDetached(DATA, await detachedBy(expiring.subkey), expiring.key.publicKey),
			),
		).toBe("invalid-signature: The signing key had expired when the signature was made.");
		let early = await detachedBy(expiring.subkey, { created: expiring.subkey.key.created });
		expect(outcome(await verifyDetached(DATA, early, expiring.key.publicKey))).toBe("ok");
	});

	test("a primary key that expired or lost its Direct Key signature", async () => {
		let created = new Date(Math.floor(Date.now() / 1000 - 3600) * 1000);
		let key = unwrap(await generateKey({ date: created }));
		let primary = primarySigner(key);
		let direct = await signature(primary, SIGNATURE_TYPE.directKey, keyHashInput(primary.key), {
			created,
			subpackets: [
				subpacket(SUBPACKET.keyFlags, Uint8Array.of(KEY_FLAG.certify | KEY_FLAG.sign), true),
				subpacket(SUBPACKET.keyExpirationTime, u32(60)),
			],
		});
		let expiring = new PublicKey({ ...key.publicKey.parts, directSignatures: [direct] });
		expect(outcome(await verifyDetached(DATA, await detachedBy(primary), expiring))).toBe(
			"invalid-signature: The signing key had expired when the signature was made.",
		);
		let unbound = new PublicKey({ ...key.publicKey.parts, directSignatures: [] });
		expect(outcome(await verifyDetached(DATA, await detachedBy(primary), unbound))).toBe(
			"invalid-signature: The primary key has no valid Direct Key signature.",
		);
	});

	test("self-signatures altered after the genuine certificate verified", async () => {
		let { key, subkey } = await keyWithSubkey();
		let certificate = key.publicKey;
		let byPrimary = unwrap(await signDetached(DATA, unwrap(await generateKey())));
		let detached = await detachedBy(subkey);
		for (let round = 0; round < 3; round++)
			expect(outcome(await verifyDetached(DATA, detached, certificate))).toBe("ok");
		expect(outcome(await verifyDetached(DATA, byPrimary.binary, certificate))).toBe(
			"unknown-signer: None of the given keys made the signature.",
		);

		let [binding] = certificate.parts.subkeys[0]?.signatures ?? [];
		let [direct] = certificate.parts.directSignatures;
		if (binding === undefined || direct === undefined) throw new Error("The key lost a signature.");

		let tamperedBinding = unwrap(readSignaturePacket(flip(binding.body, -1)));
		let rebound = new PublicKey({
			...certificate.parts,
			subkeys: [{ key: subkey.key, signatures: [tamperedBinding] }],
		});
		expect(outcome(await verifyDetached(DATA, detached, rebound))).toBe(
			"invalid-signature: The signing key is not allowed to sign data.",
		);

		let tamperedDirect = unwrap(readSignaturePacket(flip(direct.body, -1)));
		let undirected = new PublicKey({ ...certificate.parts, directSignatures: [tamperedDirect] });
		expect(outcome(await verifyDetached(DATA, detached, undirected))).toBe(
			"invalid-signature: The primary key has no valid Direct Key signature.",
		);

		let stranger = unwrap(await generateKey());
		let strangerPrimary = stranger.parts.primary;
		let transplanted = new PublicKey({
			...stranger.publicKey.parts,
			directSignatures: [direct],
			subkeys: [{ key: subkey.key, signatures: [binding] }],
		});
		expect(outcome(await verifyDetached(DATA, detached, transplanted))).toBe(
			"invalid-signature: The primary key has no valid Direct Key signature.",
		);
		let movedSubkey = new PublicKey({
			...certificate.parts,
			subkeys: [{ key: strangerPrimary, signatures: [binding] }],
		});
		expect(outcome(await verifyDetached(DATA, detached, movedSubkey))).toBe(
			"unknown-signer: None of the given keys made the signature.",
		);
		let strangerSigner = primarySigner(stranger);
		let byStranger = await detachedBy(strangerSigner);
		expect(outcome(await verifyDetached(DATA, byStranger, movedSubkey))).toBe(
			"invalid-signature: The signing key is not allowed to sign data.",
		);

		let status = await verifyKey(certificate);
		expect(status.primary.bound && status.subkeys[0]?.canSign).toBe(true);
		expect((await verifyKey(undirected)).primary.bound).toBe(false);
		expect((await verifyKey(rebound)).subkeys[0]?.bound).toBe(false);
		for (let round = 0; round < 2; round++)
			expect(outcome(await verifyDetached(DATA, detached, certificate))).toBe("ok");
	});

	test("an ECDSA key whose point is compressed is unsupported", async () => {
		let key = await webCryptoKey("ecdsa-p256");
		let signed = unwrap(await signDetached(DATA, key));
		let primary = key.publicKey.parts.primary;
		if (primary.material.kind !== "ecdsa") throw new Error("The key is not ECDSA.");
		expect(outcome(await verifyDetached(DATA, signed.binary, key.publicKey))).toBe("ok");
		let { point } = primary.material;
		let compressed = concatBytes(
			Uint8Array.of(2 + ((point.at(-1) ?? 0) & 1)),
			point.subarray(1, 33),
		);
		let material = { ...primary.material, point: compressed };
		let certificate = new PublicKey({ ...key.publicKey.parts, primary: { ...primary, material } });
		expect(outcome(await verifyDetached(DATA, signed.binary, certificate))).toBe(
			"unsupported: The signing key's algorithm is not supported.",
		);
	});

	test("a version 4 User ID certification moved to another User ID", async () => {
		let key = unwrap(await generateKey({ version: 4, userId: "Alice <alice@example.com>" }));
		let signed = unwrap(await signDetached(DATA, key));
		let certificate = key.publicKey;
		expect(outcome(await verifyDetached(DATA, signed.binary, certificate))).toBe("ok");
		let [user] = certificate.parts.users;
		if (user === undefined) throw new Error("The key lost its User ID.");
		let renamed = new PublicKey({
			...certificate.parts,
			users: [{ ...user, userId: "Eve <eve@example.com>", body: utf8("Eve <eve@example.com>") }],
		});
		expect((await verifyKey(renamed)).userIds[0]?.certified).toBe(false);
		expect(outcome(await verifyDetached(DATA, signed.binary, renamed))).toBe("ok");
		let primary = primarySigner(key);
		let restricted = await signature(
			primary,
			SIGNATURE_TYPE.positiveCertification,
			concatBytes(keyHashInput(primary.key), userIdHashInput(user.body)),
			{ subpackets: [subpacket(SUBPACKET.keyFlags, Uint8Array.of(KEY_FLAG.certify), true)] },
		);
		let certifyOnly = new PublicKey({
			...certificate.parts,
			users: [{ ...user, signatures: [restricted] }],
		});
		expect(outcome(await verifyDetached(DATA, signed.binary, certifyOnly))).toBe(
			"invalid-signature: The signing key is not allowed to sign data.",
		);
	});
});
