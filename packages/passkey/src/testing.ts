/**
 * A software authenticator for tests: it answers the options a relying party issued with
 * the exact bytes a real passkey does — CBOR attestation objects, DER signatures, a counter
 * that advances — so a server's ceremonies can be tested end to end without a browser.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bytes } from "@sdxc/crypto";

import * as CBOR from "@sdxc/cbor";
import { Base64Url, concatBytes, randomBytes, sha256 } from "@sdxc/crypto";
import { unwrap } from "@sdxc/result";

/** Encodes a WebAuthn structure as the CBOR an authenticator emits. */
function cbor(value: CBOR.CBORValue): Bytes {
	return unwrap(CBOR.encode(value));
}

/** Rewrites a raw `r || s` signature as the DER form authenticators emit. */
function toDer(raw: Bytes): Bytes {
	let integer = (half: Bytes) => {
		let value = half;
		while (value.length > 1 && value[0] === 0) value = value.subarray(1);
		let padded = (value[0] as number) & 0x80 ? concatBytes(Uint8Array.of(0), value) : value;
		return concatBytes(Uint8Array.of(0x02, padded.length), padded);
	};
	let body = concatBytes(integer(raw.subarray(0, 32)), integer(raw.subarray(32)));
	return concatBytes(Uint8Array.of(0x30, body.length), body);
}

/** Flag bits an authenticator sets on the data it signs. */
const FLAGS = {
	present: 0x01,
	verified: 0x04,
	backupEligible: 0x08,
	backedUp: 0x10,
	attested: 0x40,
};

export namespace Authenticator {
	/**
	 * The attestation statement a registration wraps the credential in: `none` is what a
	 * passkey sends, and the others exercise how a relying party treats the rest.
	 */
	export type Attestation = "none" | "packed" | "packedChain" | "noneWithStatement";

	/** How a registration ceremony departs from a well-behaved browser on the right site. */
	export interface RegisterOptions {
		/** Origin the browser reports. @default `https://<rp.id>` */
		origin?: string;
		/** @default "none" */
		attestation?: Attestation;
		/** Whether the ceremony ran inside a cross-origin frame. @default false */
		crossOrigin?: boolean;
	}

	/** How an assertion ceremony departs from a well-behaved browser on the right site. */
	export interface AuthenticateOptions {
		/** Origin the browser reports. @default `https://<rpId>` */
		origin?: string;
	}
}

/**
 * A software authenticator holding one P-256 credential, as a platform authenticator would.
 * It remembers the user handle it registered under and answers assertions with it, and its
 * `counter` is writable so a test can replay an older one.
 *
 * @example
 * let authenticator = await Authenticator.create();
 * let response = await authenticator.register(rp.register({ user }).options);
 */
export class Authenticator {
	/** Signature counter the next assertion advances from. */
	counter = 0;

	/** User handle the credential was registered under, base64url, or `null` before then. */
	userHandle: string | null = null;

	private constructor(
		private keys: CryptoKeyPair,
		private cose: Bytes,
		readonly credentialId: Bytes,
	) {}

	/** Mints a fresh P-256 credential, the shape every passkey platform uses. */
	static async create(): Promise<Authenticator> {
		let keys = await crypto.subtle.generateKey({ name: "ECDSA", namedCurve: "P-256" }, true, [
			"sign",
			"verify",
		]);
		let jwk = await crypto.subtle.exportKey("jwk", keys.publicKey);
		let cose = cbor(
			new Map<CBOR.CBORValue, CBOR.CBORValue>([
				[1, 2],
				[3, -7],
				[-1, 1],
				[-2, unwrap(Base64Url.decode(jwk.x as string))],
				[-3, unwrap(Base64Url.decode(jwk.y as string))],
			]),
		);
		return new Authenticator(keys, cose, randomBytes(16));
	}

	/** Credential id, base64url, as the relying party stores it. */
	get id(): string {
		return Base64Url.encode(this.credentialId);
	}

	/** Builds the authenticator data both ceremonies sign. */
	private async authenticatorData(rpId: string, attested: boolean): Promise<Bytes> {
		let rpIdHash = unwrap(await sha256(rpId));
		let flags =
			FLAGS.present |
			FLAGS.verified |
			FLAGS.backupEligible |
			FLAGS.backedUp |
			(attested ? FLAGS.attested : 0);
		let prefix = new Uint8Array(5);
		prefix[0] = flags;
		new DataView(prefix.buffer).setUint32(1, this.counter);
		if (!attested) return concatBytes(rpIdHash, prefix);

		let idLength = new Uint8Array(2);
		new DataView(idLength.buffer).setUint16(0, this.credentialId.length);
		return concatBytes(
			rpIdHash,
			prefix,
			new Uint8Array(16),
			idLength,
			this.credentialId,
			this.cose,
		);
	}

	/** Serializes the client data the browser signs alongside the authenticator. */
	private clientData(type: string, challenge: string, origin: string, crossOrigin: boolean): Bytes {
		return new TextEncoder().encode(JSON.stringify({ type, challenge, origin, crossOrigin }));
	}

	/** Signs data with the credential's private key, as the DER signature a key emits. */
	private async sign(data: Bytes): Promise<Bytes> {
		let raw = new Uint8Array(
			await crypto.subtle.sign({ name: "ECDSA", hash: "SHA-256" }, this.keys.privateKey, data),
		);
		return toDer(raw);
	}

	/** Builds the attestation statement for one of the supported shapes. */
	private async statement(
		attestation: Authenticator.Attestation,
		authData: Bytes,
		clientDataJSON: Bytes,
	): Promise<Map<CBOR.CBORValue, CBOR.CBORValue>> {
		if (attestation === "none") return new Map();
		if (attestation === "noneWithStatement") {
			return new Map<CBOR.CBORValue, CBOR.CBORValue>([["alg", -7]]);
		}

		let signature = await this.sign(concatBytes(authData, unwrap(await sha256(clientDataJSON))));
		let entries: [string, CBOR.CBORValue][] = [
			["alg", -7],
			["sig", signature],
		];
		if (attestation === "packedChain") entries.push(["x5c", [new Uint8Array(4)]]);
		return new Map(entries);
	}

	/** Runs a registration ceremony against the options a relying party issued. */
	async register(
		options: PublicKeyCredentialCreationOptionsJSON,
		ceremony: Authenticator.RegisterOptions = {},
	): Promise<RegistrationResponseJSON> {
		let attestation = ceremony.attestation ?? "none";
		let clientDataJSON = this.clientData(
			"webauthn.create",
			options.challenge,
			ceremony.origin ?? `https://${options.rp.id}`,
			ceremony.crossOrigin ?? false,
		);
		let authData = await this.authenticatorData(options.rp.id as string, true);
		let attestationObject = cbor(
			new Map<CBOR.CBORValue, CBOR.CBORValue>([
				["fmt", attestation.startsWith("packed") ? "packed" : "none"],
				["attStmt", await this.statement(attestation, authData, clientDataJSON)],
				["authData", authData],
			]),
		);
		this.userHandle = options.user.id;

		return {
			id: this.id,
			rawId: this.id,
			type: "public-key",
			clientExtensionResults: {},
			response: {
				clientDataJSON: Base64Url.encode(clientDataJSON),
				attestationObject: Base64Url.encode(attestationObject),
				authenticatorData: Base64Url.encode(authData),
				publicKeyAlgorithm: -7,
				transports: ["internal", "hybrid"],
			},
		};
	}

	/** Runs an assertion ceremony, advancing the signature counter as a key does. */
	async authenticate(
		options: PublicKeyCredentialRequestOptionsJSON,
		ceremony: Authenticator.AuthenticateOptions = {},
	): Promise<AuthenticationResponseJSON> {
		this.counter += 1;
		let clientDataJSON = this.clientData(
			"webauthn.get",
			options.challenge,
			ceremony.origin ?? `https://${options.rpId}`,
			false,
		);
		let authData = await this.authenticatorData(options.rpId as string, false);
		let signature = await this.sign(concatBytes(authData, unwrap(await sha256(clientDataJSON))));

		return {
			id: this.id,
			rawId: this.id,
			type: "public-key",
			clientExtensionResults: {},
			response: {
				clientDataJSON: Base64Url.encode(clientDataJSON),
				authenticatorData: Base64Url.encode(authData),
				signature: Base64Url.encode(signature),
				...(this.userHandle === null ? {} : { userHandle: this.userHandle }),
			},
		};
	}
}
