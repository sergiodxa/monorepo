/**
 * Every case the OpenPGP benchmarks time against OpenPGP.js: armoring and dearmoring, reading
 * keys, and signing and verifying Git commits, security.txt files and release downloads with
 * keys generated in each process. `bun run bench --only openpgp` reads this list.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { BenchCase, Suite } from "@sdxc/bench";

import { defineCase } from "@sdxc/bench";
import { isSuccess, unwrap } from "@sdxc/result";
import * as openpgp from "openpgp";

import type { PrivateKey, PublicKey } from "../src/index.js";

import {
	armor,
	dearmor,
	readPrivateKey,
	readPublicKey,
	readSignatures,
	signCleartext,
	signDetached,
	verifyCleartext,
	verifyDetached,
} from "../src/index.js";

/** The hash both libraries sign with, so each row hashes the same octets the same way. */
const OPENPGP_CONFIG = { preferredHashAlgorithm: openpgp.enums.hash.sha512 };

/** Operations per timed call in the rows that read a key or sign or verify a small text. */
const TIMES = 100;

/**
 * Runs `call` {@link TIMES} times in sequence, as a verifier checking a run of commits does,
 * and answers the last output.
 *
 * @param call - One operation.
 */
function repeat<Input, Output>(
	call: (input: Input) => Promise<Output>,
): (input: Input) => Promise<Output> {
	return async (input) => {
		let last = await call(input);
		for (let index = 1; index < TIMES; index++) last = await call(input);
		return last;
	};
}

/** The size of the release download and the armored message, in octets. */
const LARGE = 4 * 1024 * 1024;

/** A Git commit object as `git commit -S` hands it to the signer. */
const COMMIT = JSON.parse(
	JSON.stringify(
		[
			"tree 9bedf67800b2923982bdf60c89c57ce6b35c6f10",
			"parent 27502d0ca1e8a0f8e3c7d1b0b5c4f9e2a6d3c8b1",
			"author Alice Example <alice@example.com> 1765700000 +0000",
			"committer Alice Example <alice@example.com> 1765700000 +0000",
			"",
			"feat(openpgp): Verify commits faster",
			"",
			"Signatures over Git commits verify without re-checking the certificate.",
			"",
		].join("\n"),
	),
) as string;

/** A security.txt body (RFC 9116) as a site signs it. */
const SECURITY_TXT = JSON.parse(
	JSON.stringify(
		[
			"Contact: mailto:security@example.com",
			"Contact: https://example.com/security",
			"Expires: 2027-12-31T23:59:59Z",
			"Encryption: https://example.com/pgp-key.txt",
			"Preferred-Languages: en, es",
			"Canonical: https://example.com/.well-known/security.txt",
			"Policy: https://example.com/security-policy",
			"",
		].join("\n"),
	),
) as string;

/** Which key a case signs or verifies with. */
type KeyKind = "ed25519-v4" | "ed25519-v6" | "rsa-4096";

/** A key in the forms each library reads, generated once per process. */
interface KeyFixture {
	armoredPrivate: string;
	armoredPublic: string;
}

/** A key with each library's parsed private and public forms. */
interface Keys {
	fixture: KeyFixture;
	sdxc: { privateKey: PrivateKey; publicKey: PublicKey };
	openpgp: { privateKey: openpgp.PrivateKey; publicKey: openpgp.PublicKey };
}

/** Data and the signatures each library made over it. */
interface Signed {
	keys: Keys;
	data: Uint8Array;
	/** The armored detached signature, made by OpenPGP.js. */
	signature: string;
}

/** A cleartext message and the key that signed it. */
interface SignedText {
	keys: Keys;
	text: string;
	/** The cleartext signed message, made by OpenPGP.js. */
	message: string;
}

/**
 * Generates a key with OpenPGP.js, the way most keys in the wild are made by a tool other
 * than the verifier, and reads it with both libraries.
 *
 * @param kind - The algorithm and key version.
 */
async function generate(kind: KeyKind): Promise<Keys> {
	let userIDs = [{ name: "Alice Example", email: "alice@example.com" }];
	let generated =
		kind === "rsa-4096"
			? await openpgp.generateKey({ type: "rsa", rsaBits: 4096, userIDs, format: "armored" })
			: await openpgp.generateKey({
					type: kind === "ed25519-v6" ? "curve25519" : "ecc",
					curve: kind === "ed25519-v6" ? undefined : "curve25519Legacy",
					userIDs,
					format: "armored",
					config: { v6Keys: kind === "ed25519-v6" },
				});
	let fixture = { armoredPrivate: generated.privateKey, armoredPublic: generated.publicKey };
	return {
		fixture,
		sdxc: {
			privateKey: unwrap(await readPrivateKey(fixture.armoredPrivate)),
			publicKey: unwrap(await readPublicKey(fixture.armoredPublic)),
		},
		openpgp: {
			privateKey: await openpgp.readPrivateKey({ armoredKey: fixture.armoredPrivate }),
			publicKey: await openpgp.readKey({ armoredKey: fixture.armoredPublic }),
		},
	};
}

/**
 * Throws unless a detached signature from each library verifies with the other and both
 * sign with SHA-512, so every signing and verifying row times interoperable work.
 *
 * @param keys - The key both libraries sign with.
 * @param data - The signed octets.
 */
async function crossCheckDetached(keys: Keys, data: Uint8Array): Promise<string> {
	let ours = unwrap(await signDetached(data, keys.sdxc.privateKey)).armored;
	let theirs = await openpgpSignDetached(keys, data);
	let byThem = await openpgpVerifyDetached(keys, data, ours);
	let byUs = await verifyDetached(data, theirs, keys.sdxc.publicKey);
	if (!byThem || !isSuccess(byUs)) throw new Error("The detached signatures do not interoperate.");
	let hashes = [ours, theirs].map((armored) => unwrap(readSignatures(armored))[0]?.hash);
	if (hashes.some((hash) => hash !== "SHA-512"))
		throw new Error(`The libraries sign with ${hashes.join(" and ")}.`);
	return theirs;
}

/**
 * Throws unless a cleartext message from each library verifies with the other.
 *
 * @param keys - The key both libraries sign with.
 * @param text - The signed text.
 */
async function crossCheckCleartext(keys: Keys, text: string): Promise<string> {
	let ours = unwrap(await signCleartext(text, keys.sdxc.privateKey));
	let theirs = await openpgpSignCleartext(keys, text);
	let byThem = await openpgpVerifyCleartext(keys, ours);
	let byUs = await verifyCleartext(theirs, keys.sdxc.publicKey);
	if (!byThem || !isSuccess(byUs)) throw new Error("The cleartext messages do not interoperate.");
	return theirs;
}

/**
 * OpenPGP.js's armored detached signature over binary data.
 *
 * @param keys - The signing key.
 * @param data - The signed octets.
 */
async function openpgpSignDetached(keys: Keys, data: Uint8Array): Promise<string> {
	return await openpgp.sign({
		message: await openpgp.createMessage({ binary: data }),
		signingKeys: keys.openpgp.privateKey,
		detached: true,
		config: OPENPGP_CONFIG,
	});
}

/**
 * Whether OpenPGP.js verifies an armored detached signature over the data.
 *
 * @param keys - The verifying certificate.
 * @param data - The signed octets.
 * @param signature - The armored signature.
 */
async function openpgpVerifyDetached(
	keys: Keys,
	data: Uint8Array,
	signature: string,
): Promise<boolean> {
	let result = await openpgp.verify({
		message: await openpgp.createMessage({ binary: data }),
		signature: await openpgp.readSignature({ armoredSignature: signature }),
		verificationKeys: keys.openpgp.publicKey,
	});
	return (await result.signatures[0]?.verified) === true;
}

/**
 * OpenPGP.js's cleartext signed message.
 *
 * @param keys - The signing key.
 * @param text - The signed text.
 */
async function openpgpSignCleartext(keys: Keys, text: string): Promise<string> {
	return await openpgp.sign({
		message: await openpgp.createCleartextMessage({ text }),
		signingKeys: keys.openpgp.privateKey,
		config: OPENPGP_CONFIG,
	});
}

/**
 * Whether OpenPGP.js verifies a cleartext signed message.
 *
 * @param keys - The verifying certificate.
 * @param message - The cleartext signed message.
 */
async function openpgpVerifyCleartext(keys: Keys, message: string): Promise<boolean> {
	let result = await openpgp.verify({
		message: await openpgp.readCleartextMessage({ cleartextMessage: message }),
		verificationKeys: keys.openpgp.publicKey,
	});
	return (await result.signatures[0]?.verified) === true;
}

/**
 * Seeded octets, so every process signs and armors the same file.
 *
 * @param length - How many octets.
 */
function file(length: number): Uint8Array {
	let bytes = new Uint8Array(length);
	let state = 0x2545f491;
	for (let index = 0; index < length; index++) {
		state ^= state << 13;
		state ^= state >>> 17;
		state ^= state << 5;
		bytes[index] = state & 0xff;
	}
	return bytes;
}

/**
 * A signed fixture: a key of the kind, the data, and OpenPGP.js's detached signature,
 * cross-checked with this package's.
 *
 * @param kind - The key.
 * @param data - The signed octets.
 */
async function signed(kind: KeyKind, data: Uint8Array): Promise<Signed> {
	let keys = await generate(kind);
	return { keys, data, signature: await crossCheckDetached(keys, data) };
}

/**
 * A signed cleartext fixture, cross-checked with this package's.
 *
 * @param kind - The key.
 * @param text - The signed text.
 */
async function signedText(kind: KeyKind, text: string): Promise<SignedText> {
	let keys = await generate(kind);
	return { keys, text, message: await crossCheckCleartext(keys, text) };
}

/** ASCII armor over a 4 MB message, as a large signed or encrypted file is written out. */
const ARMOR_CASE: BenchCase = defineCase({
	name: "armor a 4 MB message",
	input: () => file(LARGE),
	libraries: [
		{ name: "@sdxc/openpgp", run: (data) => armor("message", data) },
		{
			name: "openpgp",
			package: "openpgp",
			run: (data) => openpgp.armor(openpgp.enums.armor.message, data),
		},
	],
});

/** Reading the octets back out of a 4 MB armored message. */
const DEARMOR_CASE: BenchCase = defineCase({
	name: "dearmor a 4 MB message",
	input: () => armor("message", file(LARGE)),
	libraries: [
		{ name: "@sdxc/openpgp", run: (text) => unwrap(dearmor(text)).data },
		{
			name: "openpgp",
			package: "openpgp",
			run: async (text) => (await openpgp.unarmor(text)).data,
		},
	],
});

/**
 * Reading an armored certificate, as a verifier does once per key it loads.
 *
 * @param name - The row name.
 * @param kind - The key.
 */
function readPublicCase(name: string, kind: KeyKind): BenchCase {
	return defineCase({
		name: `${name} ×${TIMES}`,
		input: async () => (await generate(kind)).fixture.armoredPublic,
		libraries: [
			{
				name: "@sdxc/openpgp",
				run: repeat(async (armored: string) => unwrap(await readPublicKey(armored)).fingerprint),
			},
			{
				name: "openpgp",
				package: "openpgp",
				run: repeat(async (armored: string) =>
					(await openpgp.readKey({ armoredKey: armored })).getFingerprint().toUpperCase(),
				),
			},
		],
	});
}

/** Reading an unprotected private key, as a server loads its signing key from a secret. */
const READ_PRIVATE_CASE: BenchCase = defineCase({
	name: `read an Ed25519 private key ×${TIMES}`,
	input: async () => (await generate("ed25519-v4")).fixture.armoredPrivate,
	libraries: [
		{
			name: "@sdxc/openpgp",
			run: repeat(async (armored: string) => unwrap(await readPrivateKey(armored)).fingerprint),
		},
		{
			name: "openpgp",
			package: "openpgp",
			run: repeat(async (armored: string) =>
				(await openpgp.readPrivateKey({ armoredKey: armored })).getFingerprint().toUpperCase(),
			),
		},
	],
});

/**
 * Verifying an armored detached signature with a certificate read once, as `git log
 * --show-signature` or a download check does.
 *
 * @param name - The row name.
 * @param kind - The key.
 * @param data - Builds the signed octets.
 */
function verifyDetachedCase(
	name: string,
	kind: KeyKind,
	data: () => Uint8Array,
	small: boolean,
): BenchCase {
	let times = <Output>(call: (input: Signed) => Promise<Output>) => (small ? repeat(call) : call);
	return defineCase({
		name: small ? `${name} ×${TIMES}` : name,
		input: async () => await signed(kind, data()),
		libraries: [
			{
				name: "@sdxc/openpgp",
				run: times(async (input) =>
					isSuccess(await verifyDetached(input.data, input.signature, input.keys.sdxc.publicKey)),
				),
			},
			{
				name: "openpgp",
				package: "openpgp",
				run: times(
					async (input) => await openpgpVerifyDetached(input.keys, input.data, input.signature),
				),
			},
		],
	});
}

/** Verifying a cleartext signed security.txt with a version 6 certificate read once. */
const VERIFY_CLEARTEXT_CASE: BenchCase = defineCase({
	name: `verify a signed security.txt (v6 Ed25519) ×${TIMES}`,
	input: async () => await signedText("ed25519-v6", SECURITY_TXT),
	libraries: [
		{
			name: "@sdxc/openpgp",
			run: repeat(async (input: SignedText) =>
				isSuccess(await verifyCleartext(input.message, input.keys.sdxc.publicKey)),
			),
		},
		{
			name: "openpgp",
			package: "openpgp",
			run: repeat(
				async (input: SignedText) => await openpgpVerifyCleartext(input.keys, input.message),
			),
		},
	],
});

/**
 * Making an armored detached signature with a private key read once.
 *
 * @param name - The row name.
 * @param kind - The key.
 * @param data - Builds the signed octets.
 */
function signDetachedCase(
	name: string,
	kind: KeyKind,
	data: () => Uint8Array,
	small: boolean,
): BenchCase {
	let times = <Output>(call: (input: Signed) => Promise<Output>) => (small ? repeat(call) : call);
	return defineCase({
		name: small ? `${name} ×${TIMES}` : name,
		input: async () => await signed(kind, data()),
		libraries: [
			{
				name: "@sdxc/openpgp",
				run: times(
					async (input) =>
						unwrap(await signDetached(input.data, input.keys.sdxc.privateKey)).armored,
				),
			},
			{
				name: "openpgp",
				package: "openpgp",
				run: times(async (input) => await openpgpSignDetached(input.keys, input.data)),
			},
		],
	});
}

/** Signing a security.txt as a cleartext message with a version 6 key read once. */
const SIGN_CLEARTEXT_CASE: BenchCase = defineCase({
	name: `sign a security.txt (v6 Ed25519) ×${TIMES}`,
	input: async () => await signedText("ed25519-v6", SECURITY_TXT),
	libraries: [
		{
			name: "@sdxc/openpgp",
			run: repeat(async (input: SignedText) =>
				unwrap(await signCleartext(input.text, input.keys.sdxc.privateKey)),
			),
		},
		{
			name: "openpgp",
			package: "openpgp",
			run: repeat(async (input: SignedText) => await openpgpSignCleartext(input.keys, input.text)),
		},
	],
});

/** The commit object's octets, as Git hands them to the signer. */
function commit(): Uint8Array {
	return new TextEncoder().encode(COMMIT);
}

/** A 4 MB release download. */
function download(): Uint8Array {
	return file(LARGE);
}

/**
 * Compares outputs the libraries share a form for: equal octets, equal strings ignoring case
 * (fingerprints), equal booleans, and for armored text the octets it decodes to. Signatures
 * differ on every call, so two armored signatures only need to decode.
 *
 * @param output - Another library's output.
 * @param reference - This package's output.
 */
function verify(output: unknown, reference: unknown): string | undefined {
	if (output instanceof Uint8Array && reference instanceof Uint8Array) {
		if (output.length !== reference.length) return `${output.length} octets`;
		return output.every((byte, index) => byte === reference[index]) ? undefined : "other octets";
	}
	if (typeof output === "boolean") return output === reference ? undefined : String(output);
	if (typeof output !== "string" || typeof reference !== "string") return "another shape";
	if (!output.includes("-----BEGIN PGP"))
		return output.toUpperCase() === reference.toUpperCase() ? undefined : output;
	let ours = dearmor(reference.slice(reference.indexOf("-----BEGIN PGP SIGNATURE")));
	let theirs = dearmor(output.slice(output.indexOf("-----BEGIN PGP SIGNATURE")));
	if (output.startsWith("-----BEGIN PGP MESSAGE")) theirs = dearmor(output);
	if (reference.startsWith("-----BEGIN PGP MESSAGE")) ours = dearmor(reference);
	if (!isSuccess(ours) || !isSuccess(theirs)) return "unreadable armor";
	if (ours.data.type === "message") return verify(theirs.data.data, ours.data.data);
	return undefined;
}

export const SUITE: Suite = {
	layout: "tables",
	verify,
	cases: [
		readPublicCase("read an Ed25519 public key", "ed25519-v4"),
		readPublicCase("read an RSA-4096 public key", "rsa-4096"),
		READ_PRIVATE_CASE,
		verifyDetachedCase("verify a Git commit signature (Ed25519)", "ed25519-v4", commit, true),
		VERIFY_CLEARTEXT_CASE,
		verifyDetachedCase("verify a 4 MB download signature (RSA-4096)", "rsa-4096", download, false),
		verifyDetachedCase("verify a 4 MB download signature (Ed25519)", "ed25519-v4", download, false),
		signDetachedCase("sign a Git commit (Ed25519)", "ed25519-v4", commit, true),
		SIGN_CLEARTEXT_CASE,
		signDetachedCase("sign a 4 MB download (Ed25519)", "ed25519-v4", download, false),
		ARMOR_CASE,
		DEARMOR_CASE,
	],
};
