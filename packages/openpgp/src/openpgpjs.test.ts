/**
 * Tests that signatures interoperate with OpenPGP.js in both directions: detached and
 * cleartext signatures over version 4 and 6 Ed25519 and RSA keys it generates, each made by
 * one library and verified by the other, and refused by both once the data changes.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import { isFailure, unwrap } from "@sdxc/result";
import * as openpgp from "openpgp";
import { describe, expect, test } from "vitest";

import {
	readPrivateKey,
	readPublicKey,
	signCleartext,
	signDetached,
	verifyCleartext,
	verifyDetached,
} from "./index.js";

/** A release file's octets. */
const DATA = new TextEncoder().encode("release-1.0.0.tar.gz contents\n");

/** A security.txt body with a dash-escaped line. */
const TEXT =
	"Contact: mailto:security@example.com\n- not a header\nExpires: 2027-12-31T23:59:59Z\n";

/** The keys OpenPGP.js generates, by name. */
const KINDS = {
	"version 4 Ed25519": { type: "ecc", curve: "curve25519Legacy" },
	"version 6 Ed25519": { type: "curve25519", config: { v6Keys: true } },
	"RSA-2048": { type: "rsa", rsaBits: 2048 },
} as const;

/**
 * Whether OpenPGP.js verifies the message's first signature.
 *
 * @param result - What `openpgp.verify` answered.
 */
async function verifiedByOpenPgp(result: openpgp.VerifyMessageResult): Promise<boolean> {
	let verified = result.signatures[0]?.verified;
	return verified === undefined ? false : await verified.catch(() => false);
}

describe("OpenPGP.js interoperability", () => {
	for (let [name, options] of Object.entries(KINDS)) {
		test(`${name} signatures verify in both libraries`, async () => {
			let generated = await openpgp.generateKey({
				...options,
				userIDs: [{ name: "Alice", email: "alice@example.com" }],
			});
			let theirPrivate = await openpgp.readPrivateKey({ armoredKey: generated.privateKey });
			let theirPublic = await openpgp.readKey({ armoredKey: generated.publicKey });
			let ourPrivate = unwrap(await readPrivateKey(generated.privateKey));
			let ourPublic = unwrap(await readPublicKey(generated.publicKey));
			expect(ourPublic.fingerprint).toBe(theirPublic.getFingerprint().toUpperCase());

			let ours = unwrap(await signDetached(DATA, ourPrivate)).armored;
			let verify = async (data: Uint8Array, armored: string) =>
				await verifiedByOpenPgp(
					await openpgp.verify({
						message: await openpgp.createMessage({ binary: data }),
						signature: await openpgp.readSignature({ armoredSignature: armored }),
						verificationKeys: theirPublic,
					}),
				);
			expect(await verify(DATA, ours)).toBe(true);
			expect(await verify(DATA.slice(1), ours)).toBe(false);

			let theirs = await openpgp.sign({
				message: await openpgp.createMessage({ binary: DATA }),
				signingKeys: theirPrivate,
				detached: true,
			});
			expect(unwrap(await verifyDetached(DATA, theirs, ourPublic)).primaryKey).toBe(
				ourPublic.fingerprint,
			);
			expect(isFailure(await verifyDetached(DATA.slice(1), theirs, ourPublic))).toBe(true);

			let ourText = unwrap(await signCleartext(TEXT, ourPrivate));
			let read = await openpgp.readCleartextMessage({ cleartextMessage: ourText });
			expect(
				await verifiedByOpenPgp(
					await openpgp.verify({ message: read, verificationKeys: theirPublic }),
				),
			).toBe(true);
			let theirText = await openpgp.sign({
				message: await openpgp.createCleartextMessage({ text: TEXT }),
				signingKeys: theirPrivate,
			});
			expect(unwrap(await verifyCleartext(theirText, ourPublic)).text).toBe(TEXT);
			expect(
				isFailure(await verifyCleartext(theirText.replace("security@", "attacker@"), ourPublic)),
			).toBe(true);
		});
	}
});
