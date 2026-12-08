/**
 * The OpenID Connect hash claims (`at_hash`, `c_hash`, `s_hash`): the left half of a hash
 * of the access token, code or state, which binds them to the ID token beside them. The
 * hash function follows the ID token's own `alg`, so the helper takes that `alg`.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import * as jose from "jose";

/**
 * The hash each `alg` pairs with. Ed25519 uses SHA-512, as the OpenID Connect errata set
 * for EdDSA ID tokens.
 */
const HASHES: Record<string, string | undefined> = {
	ES256: "SHA-256",
	RS256: "SHA-256",
	PS256: "SHA-256",
	HS256: "SHA-256",
	ES384: "SHA-384",
	RS384: "SHA-384",
	PS384: "SHA-384",
	HS384: "SHA-384",
	ES512: "SHA-512",
	RS512: "SHA-512",
	PS512: "SHA-512",
	HS512: "SHA-512",
	Ed25519: "SHA-512",
	EdDSA: "SHA-512",
};

/**
 * The `at_hash`/`c_hash` value for a token or code (OpenID Connect Core §3.1.3.6 and
 * §3.3.2.11): base64url of the left half of its hash under the ID token's `alg`. Compare
 * it with the claim, reading `alg` from the verified token's `protectedHeader`.
 *
 * @param value - The access token, authorization code or state, exactly as received.
 * @param alg - The ID token's `alg`.
 * @returns The base64url half-hash.
 * @throws {TypeError} For an `alg` with no hash on record.
 * @example
 * let expected = await tokenHash(accessToken, idToken.protectedHeader?.alg ?? "");
 */
export async function tokenHash(value: string, alg: string): Promise<string> {
	let hash = HASHES[alg];
	if (!hash) throw new TypeError(`No OpenID Connect hash is defined for ${alg}`);

	let digest = new Uint8Array(await crypto.subtle.digest(hash, new TextEncoder().encode(value)));
	return jose.base64url.encode(digest.slice(0, digest.length / 2));
}
