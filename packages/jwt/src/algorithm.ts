/**
 * The signature algorithms tokens are signed with and verified against, one
 * export each, kept in a module of its own so a caller that needs only the
 * names carries nothing else to read them.
 *
 * @example import * as Algorithm from "@sdxc/jwt/algorithm";
 * @example import { ES256 } from "@sdxc/jwt/algorithm";
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

/** ECDSA over P-256 with SHA-256, the algorithm `JWK.signingKeys` mints keys for. */
export const ES256 = "ES256";

/** ECDSA over P-384 with SHA-384. */
export const ES384 = "ES384";

/** ECDSA over P-521 with SHA-512. */
export const ES512 = "ES512";

/** RSASSA-PKCS1-v1_5 with SHA-256, what most upstream identity providers sign with. */
export const RS256 = "RS256";

/** RSASSA-PKCS1-v1_5 with SHA-384. */
export const RS384 = "RS384";

/** RSASSA-PKCS1-v1_5 with SHA-512. */
export const RS512 = "RS512";

/** RSASSA-PSS with SHA-256, salted with as many bytes as the hash is long (RFC 7518 §3.5). */
export const PS256 = "PS256";

/** RSASSA-PSS with SHA-384 and a 48-byte salt. */
export const PS384 = "PS384";

/** RSASSA-PSS with SHA-512 and a 64-byte salt. */
export const PS512 = "PS512";

/**
 * EdDSA over the Ed25519 curve, under the fully-specified name RFC 9864 registers;
 * its nonce derives from the key and message, keeping the ECDSA nonce-reuse leak
 * that exposes a private key out of reach.
 */
export const Ed25519 = "Ed25519";

/**
 * HMAC with SHA-256 over a shared secret. `JWT.verify` accepts an HMAC algorithm only
 * when the caller lists it in `algorithms`, so a public key is never used as a secret.
 */
export const HS256 = "HS256";

/** HMAC with SHA-384, accepted by `JWT.verify` only when listed in `algorithms`. */
export const HS384 = "HS384";

/** HMAC with SHA-512, accepted by `JWT.verify` only when listed in `algorithms`. */
export const HS512 = "HS512";
