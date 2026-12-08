/**
 * Public surface of `@sdxc/jwt`: the `JWT` payload class with its RFC 8417
 * `SecurityEventToken` and RFC 9449 `DPoPProof` subclasses, the `JWK` key namespace,
 * the OIDC `tokenHash` helper, and the storage contract key rotation is written against.
 *
 * The claim parser behind `JWT`'s accessors stays internal, existing solely for
 * token classes to read their own claims through.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

export type { KeyStorage, KeyStorageListOptions, KeyStorageListResult } from "./key-storage.js";

export { DPoPProof } from "./dpop-proof.js";
export { JWK } from "./jwk.js";
export { JWT } from "./jwt.js";
export { MalformedJWTError } from "./malformed-jwt-error.js";
export { SecurityEventToken } from "./security-event-token.js";
export { tokenHash } from "./token-hash.js";
