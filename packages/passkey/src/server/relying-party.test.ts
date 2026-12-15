/**
 * Ceremony tests driven by the package's software authenticator, which produces the
 * exact bytes a real one does, so the relying party is exercised against real
 * ceremonies rather than against fixtures of itself.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Base64Url, randomBytes } from "@sdxc/crypto";
import { isFailure, isSuccess, unwrap } from "@sdxc/result";
import { describe, expect, test } from "vitest";

import {
	AttestationError,
	ChallengeMismatchError,
	CounterError,
	CrossOriginError,
	CredentialMismatchError,
	OriginMismatchError,
	RelyingPartyMismatchError,
	SignatureError,
	UnsupportedAlgorithmError,
} from "../errors.js";
import { Authenticator } from "../testing.js";

import { RelyingParty } from "./relying-party.js";

/** Relying party under test, matching the authenticator's default origin. */
function relyingParty() {
	return new RelyingParty({ id: "example.com", name: "Example" });
}

describe("RelyingParty", () => {
	test("registers a credential and then accepts its assertion", async () => {
		let rp = relyingParty();
		let authenticator = await Authenticator.create();

		let ceremony = rp.register({ user: { id: "usr_1", name: "ana@example.com" } });
		let registered = await rp.verifyRegistration(await authenticator.register(ceremony.options), {
			challenge: ceremony.challenge,
		});

		expect(isSuccess(registered)).toBe(true);
		let passkey = unwrap(registered);
		expect(passkey.algorithm).toBe(-7);
		expect(passkey.transports).toEqual(["internal", "hybrid"]);
		expect(passkey.backedUp).toBe(true);
		expect(passkey.syncable).toBe(true);

		let assertion = rp.authenticate({ allow: [passkey.id] });
		let verified = await rp.verifyAuthentication(
			await authenticator.authenticate(assertion.options),
			{ challenge: assertion.challenge, passkey },
		);

		expect(isSuccess(verified)).toBe(true);
		expect(unwrap(verified).counter).toBe(1);
		expect(unwrap(verified).userHandle).toBe(Base64Url.encode("usr_1"));
	});

	test("refuses a response signed for another challenge", async () => {
		let rp = relyingParty();
		let authenticator = await Authenticator.create();
		let ceremony = rp.register({ user: { id: "usr_1", name: "ana@example.com" } });

		let result = await rp.verifyRegistration(await authenticator.register(ceremony.options), {
			challenge: Base64Url.encode(randomBytes(32)),
		});

		expect(isFailure(result)).toBe(true);
		expect(isFailure(result) && result.error).toBeInstanceOf(ChallengeMismatchError);
	});

	test("refuses a ceremony run on another origin", async () => {
		let rp = relyingParty();
		let authenticator = await Authenticator.create();
		let ceremony = rp.register({ user: { id: "usr_1", name: "ana@example.com" } });

		let result = await rp.verifyRegistration(
			await authenticator.register(ceremony.options, { origin: "https://evil.example" }),
			{ challenge: ceremony.challenge },
		);

		expect(isFailure(result) && result.error).toBeInstanceOf(OriginMismatchError);
	});

	test("refuses a credential bound to another relying party", async () => {
		let rp = relyingParty();
		let authenticator = await Authenticator.create();
		let ceremony = rp.register({ user: { id: "usr_1", name: "ana@example.com" } });
		let response = await authenticator.register(
			{ ...ceremony.options, rp: { id: "other.example", name: "Other" } },
			{ origin: "https://example.com" },
		);

		let result = await rp.verifyRegistration(response, { challenge: ceremony.challenge });

		expect(isFailure(result) && result.error).toBeInstanceOf(RelyingPartyMismatchError);
	});

	test("refuses an assertion whose signature was altered", async () => {
		let rp = relyingParty();
		let authenticator = await Authenticator.create();
		let registration = rp.register({ user: { id: "usr_1", name: "ana@example.com" } });
		let passkey = unwrap(
			await rp.verifyRegistration(await authenticator.register(registration.options), {
				challenge: registration.challenge,
			}),
		);

		let ceremony = rp.authenticate();
		let response = await authenticator.authenticate(ceremony.options);
		let signature = unwrap(Base64Url.decode(response.response.signature));
		let tampered = Uint8Array.from(signature, (byte, index) =>
			index === signature.length - 1 ? byte ^ 0xff : byte,
		);
		response.response.signature = Base64Url.encode(tampered);

		let result = await rp.verifyAuthentication(response, {
			challenge: ceremony.challenge,
			passkey,
		});

		expect(isFailure(result) && result.error).toBeInstanceOf(SignatureError);
	});

	test("refuses an assertion whose counter did not advance", async () => {
		let rp = relyingParty();
		let authenticator = await Authenticator.create();
		let registration = rp.register({ user: { id: "usr_1", name: "ana@example.com" } });
		let passkey = unwrap(
			await rp.verifyRegistration(await authenticator.register(registration.options), {
				challenge: registration.challenge,
			}),
		);

		let ceremony = rp.authenticate();
		let response = await authenticator.authenticate(ceremony.options);
		let replayed = await rp.verifyAuthentication(response, {
			challenge: ceremony.challenge,
			passkey: { ...passkey, counter: 5 },
		});

		expect(isFailure(replayed) && replayed.error).toBeInstanceOf(CounterError);
	});

	test("refuses an assertion from a credential the account does not hold", async () => {
		let rp = relyingParty();
		let authenticator = await Authenticator.create();
		let registration = rp.register({ user: { id: "usr_1", name: "ana@example.com" } });
		let passkey = unwrap(
			await rp.verifyRegistration(await authenticator.register(registration.options), {
				challenge: registration.challenge,
			}),
		);

		let ceremony = rp.authenticate();
		let response = await authenticator.authenticate(ceremony.options);

		let result = await rp.verifyAuthentication(response, {
			challenge: ceremony.challenge,
			passkey: { ...passkey, id: Base64Url.encode(randomBytes(16)) },
		});

		expect(isFailure(result) && result.error).toBeInstanceOf(CredentialMismatchError);
	});

	test("verifies a packed self-attestation the credential key signed", async () => {
		let rp = relyingParty();
		let authenticator = await Authenticator.create();
		let ceremony = rp.register({ user: { id: "usr_1", name: "ana@example.com" } });

		let result = await rp.verifyRegistration(
			await authenticator.register(ceremony.options, { attestation: "packed" }),
			{ challenge: ceremony.challenge },
		);

		expect(isSuccess(result)).toBe(true);
		expect(unwrap(result).attestation).toBe("packed");
	});

	test("refuses a statement whose chain it cannot anchor", async () => {
		let rp = relyingParty();
		let authenticator = await Authenticator.create();
		let ceremony = rp.register({ user: { id: "usr_1", name: "ana@example.com" } });

		let result = await rp.verifyRegistration(
			await authenticator.register(ceremony.options, { attestation: "packedChain" }),
			{ challenge: ceremony.challenge },
		);

		expect(isFailure(result) && result.error).toBeInstanceOf(AttestationError);
	});

	test("refuses a none attestation that smuggles a statement", async () => {
		let rp = relyingParty();
		let authenticator = await Authenticator.create();
		let ceremony = rp.register({ user: { id: "usr_1", name: "ana@example.com" } });

		let result = await rp.verifyRegistration(
			await authenticator.register(ceremony.options, { attestation: "noneWithStatement" }),
			{ challenge: ceremony.challenge },
		);

		expect(isFailure(result) && result.error).toBeInstanceOf(AttestationError);
	});

	test("refuses a ceremony run inside a cross-origin frame", async () => {
		let rp = relyingParty();
		let authenticator = await Authenticator.create();
		let ceremony = rp.register({ user: { id: "usr_1", name: "ana@example.com" } });

		let result = await rp.verifyRegistration(
			await authenticator.register(ceremony.options, { crossOrigin: true }),
			{ challenge: ceremony.challenge },
		);

		expect(isFailure(result) && result.error).toBeInstanceOf(CrossOriginError);
	});

	test("accepts a framed ceremony once the relying party opts in", async () => {
		let rp = new RelyingParty({ id: "example.com", name: "Example", allowFramed: true });
		let authenticator = await Authenticator.create();
		let ceremony = rp.register({ user: { id: "usr_1", name: "ana@example.com" } });

		let result = await rp.verifyRegistration(
			await authenticator.register(ceremony.options, { crossOrigin: true }),
			{ challenge: ceremony.challenge },
		);

		expect(isSuccess(result)).toBe(true);
	});

	test("refuses a credential using an algorithm it never offered", async () => {
		let rp = new RelyingParty({ id: "example.com", name: "Example", algorithms: [-257] });
		let authenticator = await Authenticator.create();
		let ceremony = rp.register({ user: { id: "usr_1", name: "ana@example.com" } });

		let result = await rp.verifyRegistration(await authenticator.register(ceremony.options), {
			challenge: ceremony.challenge,
		});

		expect(isFailure(result) && result.error).toBeInstanceOf(UnsupportedAlgorithmError);
	});

	test("rejects a user id that overflows the user handle", () => {
		let rp = relyingParty();
		expect(() => rp.register({ user: { id: "x".repeat(65), name: "ana@example.com" } })).toThrow(
			RangeError,
		);
	});
});
