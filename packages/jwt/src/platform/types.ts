/**
 * The contract every `#platform/signature` variant meets: making and checking a JWS signature
 * and base64url-encoding a serialized segment, so each runtime takes its fastest native path
 * behind one signature checked by TypeScript.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

/** How one JWS algorithm signs: its family, hash, and the Web Crypto parameters it maps to. */
export interface SignatureAlgorithm {
	/** The `alg` header value. */
	alg: string;
	/** The signature family, which decides how a native call is made. */
	kind: "hmac" | "rsa" | "pss" | "ecdsa" | "eddsa";
	/** `node:crypto`'s name for the digest; unused by Ed25519. */
	hash: "sha256" | "sha384" | "sha512";
	/** The salt length RSA-PSS signs with: as many bytes as the hash is long. */
	saltLength: number;
	/** The parameters a key must have been imported with: name, hash and curve. */
	key: { name: string; hash?: string; namedCurve?: string };
	/** The parameters `crypto.subtle.sign` and `verify` take. */
	signing: AlgorithmIdentifier | RsaPssParams | EcdsaParams;
}

/**
 * A key a variant signs or verifies with: a `CryptoKey`, or an HMAC secret as bytes or as
 * text keyed with its UTF-8 bytes.
 */
export type SignatureKey = CryptoKey | Uint8Array | string;

/** One runtime's signature primitives, answering what every other variant answers. */
export interface SignaturePlatform {
	/** The file the runtime resolved, which the per-variant tests assert. */
	variant: "node" | "bun" | "web";
	/**
	 * Whether the signature verifies over the signing input, or `null` when the runtime refused
	 * the key or the call, so the caller can answer as its reference implementation does.
	 *
	 * @param algorithm - The algorithm, already matched to the key.
	 * @param key - The public key or secret.
	 * @param input - The ASCII signing input, `header.payload`.
	 * @param signature - The decoded signature.
	 */
	verify(
		algorithm: SignatureAlgorithm,
		key: SignatureKey,
		input: string,
		signature: Uint8Array,
	): boolean | null | Promise<boolean | null>;
	/**
	 * The base64url signature over the signing input, or `null` when the runtime refused the key
	 * or the call.
	 *
	 * @param algorithm - The algorithm, already matched to the key.
	 * @param key - The private key or secret.
	 * @param input - The ASCII signing input, `header.payload`.
	 */
	sign(
		algorithm: SignatureAlgorithm,
		key: SignatureKey,
		input: string,
	): string | null | Promise<string | null>;
	/**
	 * Whether every character of a segment is ASCII, which jose requires of a payload segment
	 * before it checks the signature over it.
	 *
	 * @param segment - The encoded segment.
	 */
	ascii(segment: string): boolean;
	/**
	 * A base64url segment's bytes, accepting exactly what `Uint8Array.fromBase64` accepts
	 * under the `base64url` alphabet with loose last-chunk handling: ASCII whitespace anywhere,
	 * optional padding, and non-zero bits in the last character.
	 *
	 * @param segment - The encoded segment.
	 * @returns The bytes, or `undefined` for a segment that decoder refuses.
	 */
	bytes(segment: string): Uint8Array | undefined;
	/**
	 * A base64url segment decoded as strict UTF-8, accepting the segments {@link bytes} does.
	 *
	 * @param segment - The encoded segment.
	 * @returns The text, or `undefined` for a segment that is not base64url or not UTF-8.
	 */
	text(segment: string): string | undefined;
	/**
	 * Text as UTF-8, base64url-encoded without padding: a lone surrogate becomes U+FFFD.
	 *
	 * @param text - A serialized header or claim set.
	 */
	encode(text: string): string;
	/**
	 * Notes the PKCS#8 PEM a non-extractable private key was imported from, so a variant that
	 * signs with its own key objects can sign with it.
	 *
	 * @param key - The imported private key.
	 * @param pem - The PEM it was imported from.
	 */
	remember(key: CryptoKey, pem: string): void;
}
