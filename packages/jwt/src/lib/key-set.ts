/**
 * Local JSON Web Key Sets that answer a token's key without a round trip through promises
 * once jose has imported it: jose's own resolver picks and imports every key, and a
 * synchronous lookup reuses its answer for the next token whose header selects the same key.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import * as jose from "jose";

/** The key type and curve a JWKS member needs for each algorithm, as jose selects keys. */
const SELECTION = new Map<string, { kty: string; crv?: string }>([
	["RS256", { kty: "RSA" }],
	["RS384", { kty: "RSA" }],
	["RS512", { kty: "RSA" }],
	["PS256", { kty: "RSA" }],
	["PS384", { kty: "RSA" }],
	["PS512", { kty: "RSA" }],
	["ES256", { kty: "EC", crv: "P-256" }],
	["ES384", { kty: "EC", crv: "P-384" }],
	["ES512", { kty: "EC", crv: "P-521" }],
	["EdDSA", { kty: "OKP", crv: "Ed25519" }],
	["Ed25519", { kty: "OKP", crv: "Ed25519" }],
]);

/** Where a key set made here keeps its synchronous lookup. */
const LOOKUP = Symbol("lookup");

/** Answers the key jose already resolved for a header, or `undefined` to ask jose again. */
export type KeyLookup = (header: jose.JWSHeaderParameters) => jose.CryptoKey | undefined;

/** A resolver made here, carrying its lookup. */
interface LocalKeySet extends jose.JWTVerifyGetKey {
	[LOOKUP]?: KeyLookup;
}

/**
 * Whether a JWKS member may verify a token signed with `alg` and naming `kid`, by jose's own
 * rule: a boolean `ext`, unique string `key_ops` that include `verify`, the algorithm's key
 * type and curve, the token's `kid`, the member's `alg` when it names one, and `use` of `sig`.
 *
 * @param jwk - The member, as snapshotted.
 * @param selection - The key type and curve the algorithm needs.
 * @param alg - The token's algorithm.
 * @param kid - The token's key id.
 */
function usable(
	jwk: jose.JWK,
	selection: { kty: string; crv?: string },
	alg: string,
	kid: unknown,
): boolean {
	let { kty, key_ops: keyOps, ext, kid: jwkKid, alg: jwkAlg, use, crv } = jwk;
	if (ext !== undefined && typeof ext !== "boolean") return false;
	if (
		keyOps !== undefined &&
		!(
			Array.isArray(keyOps) &&
			keyOps.every(
				(operation, index) => typeof operation === "string" && keyOps.indexOf(operation) === index,
			) &&
			keyOps.includes("verify")
		)
	) {
		return false;
	}
	if (kty !== selection.kty) return false;
	if (kid !== undefined && (typeof kid !== "string" || kid !== jwkKid)) return false;
	if (jwkAlg === undefined ? kty === "AKP" : alg !== jwkAlg) return false;
	if (use !== undefined && use !== "sig") return false;
	return !selection.crv || crv === selection.crv;
}

/**
 * Builds a resolver over a local key set that answers exactly what jose's answers, and
 * attaches a lookup that skips jose for a header selecting a key jose has already imported.
 *
 * @param jwks - The key set.
 * @returns The resolver, carrying jose's `jwks()` reader.
 * @throws {jose.errors.JWKSInvalid} When jose refuses the set.
 */
export function createLocalKeySet(jwks: jose.JSONWebKeySet): jose.JWTVerifyGetKey {
	let resolver = jose.createLocalJWKSet(jwks);
	let members = (structuredClone(jwks) as jose.JSONWebKeySet).keys;
	let imported = members.map(() => new Map<string, jose.CryptoKey>());

	/**
	 * The one member a header selects, or `undefined` when it selects none or several.
	 *
	 * @param header - The header jose selects by.
	 */
	let selected = (header: jose.JWSHeaderParameters): number | undefined => {
		let { alg, kid } = header;
		let selection = typeof alg === "string" ? SELECTION.get(alg) : undefined;
		if (!selection) return undefined;
		let found: number | undefined;
		for (let index = 0; index < members.length; index++) {
			if (!usable(members[index] as jose.JWK, selection, alg as string, kid)) continue;
			if (found !== undefined) return undefined;
			found = index;
		}
		return found;
	};

	let keySet: LocalKeySet = async (protectedHeader, token) => {
		let key = await resolver(protectedHeader, token);
		let header = { ...protectedHeader, ...token?.header };
		let index = selected(header);
		if (index !== undefined && typeof header.alg === "string") {
			imported[index]?.set(header.alg, key as jose.CryptoKey);
		}
		return key;
	};

	keySet[LOOKUP] = (header) => {
		let index = selected(header);
		return index === undefined ? undefined : imported[index]?.get(header.alg as string);
	};

	return Object.defineProperty(keySet, "jwks", {
		value: (resolver as unknown as { jwks: () => jose.JSONWebKeySet }).jwks,
	});
}

/**
 * The lookup of a resolver made by {@link createLocalKeySet}, if it is one.
 *
 * @param resolver - Any resolver.
 */
export function lookupOf(resolver: jose.JWTVerifyGetKey): KeyLookup | undefined {
	return (resolver as LocalKeySet)[LOOKUP];
}
