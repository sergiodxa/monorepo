/**
 * A JWT payload as an object with typed accessors, meant to be subclassed.
 *
 * A decoded token is a bag of `unknown`, and reading claims straight off it spreads
 * the same string literals and the same type checks across every call site. `JWT`
 * gives each kind of token a class instead: the registered claims arrive as getters,
 * an application adds its own on top through `this.parser`, and signing, verifying,
 * and decoding all produce an instance of that class.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { DurationString } from "@sdxc/duration";

import { toSeconds } from "@sdxc/duration";
import * as jose from "jose";

import type { JWK } from "./jwk.js";

import * as SignatureAlgorithm from "./algorithm.js";
import { HMAC_ALGORITHMS, LEGACY_EDDSA, publicJwk } from "./jwk.js";
import * as jws from "./lib/jws.js";
import { createLocalKeySet, lookupOf } from "./lib/key-set.js";
import { ObjectParser } from "./lib/parser.js";
import { MalformedJWTError } from "./malformed-jwt-error.js";

/** Milliseconds in a second, for converting between epoch claims and `Date`. */
const MS_PER_SECOND = 1000;

/** The `typ` header a token carries when its class names no media type of its own. */
const DEFAULT_TYPE = "JWT";

/**
 * Algorithms `verify` accepts when the caller pins none: every asymmetric one plus
 * the deprecated `EdDSA` name, so a token presenting `none`, an HMAC or any other
 * algorithm is refused before its key is looked up.
 */
const DEFAULT_ALGORITHMS: string[] = [
	...Object.values(SignatureAlgorithm).filter((alg) => !HMAC_ALGORITHMS.has(alg)),
	LEGACY_EDDSA,
];

/** The unsecured algorithm (RFC 7519 §6), refused even when a caller lists it. */
const UNSECURED = "none";

/** Encodes an HMAC secret given as text into the bytes it is keyed with (OIDC Core §10.1). */
const ENCODER = new TextEncoder();

/**
 * The two names an Ed25519 signature goes by, each mapped to the other. RFC 9864
 * deprecates `EdDSA` for `Ed25519`; tokens and key sets written under either name
 * verify against keys published under the other.
 */
const EDWARDS_ALIASES: Record<string, string | undefined> = {
	[SignatureAlgorithm.Ed25519]: LEGACY_EDDSA,
	[LEGACY_EDDSA]: SignatureAlgorithm.Ed25519,
};

/** The algorithms accepted when the caller pins none, computed once. */
const DEFAULT_ACCEPTED: string[] = [...new Set(DEFAULT_ALGORITHMS)];

/**
 * The accepted algorithms with each Ed25519 name joined by its alias, so pinning
 * `Ed25519` keeps accepting tokens signed before the rename, and with `none` dropped,
 * so an unsigned token fails whatever the caller listed.
 *
 * @param algorithms - What the caller pinned, if anything.
 */
function acceptedAlgorithms(algorithms: string[] = DEFAULT_ALGORITHMS): string[] {
	if (algorithms === DEFAULT_ALGORITHMS) return DEFAULT_ACCEPTED;
	if (Array.isArray(algorithms) && algorithms.every(needsNoRewrite)) return algorithms;
	let aliases = algorithms.flatMap((alg) => EDWARDS_ALIASES[alg] ?? []);
	return [...new Set([...algorithms, ...aliases])].filter((alg) => alg !== UNSECURED);
}

/**
 * Whether an algorithm the caller pinned stays as written: a name with no Ed25519 alias that
 * is not `none`, so a list of only such names is already the accepted list.
 *
 * @param alg - One pinned algorithm.
 */
function needsNoRewrite(alg: string): boolean {
	return alg !== UNSECURED && EDWARDS_ALIASES[alg] === undefined;
}

/** The options a caller who passed none verifies with. */
const NO_OPTIONS: JWT.VerifyOptions = {};

/**
 * The `typ` a token must carry: the caller's, or the class's own when it is explicitly typed.
 *
 * @param type - The calling class's `typ`.
 * @param options - What the caller asked for.
 */
function expectedType(type: string, options: JWT.VerifyOptions): string | undefined {
	return options.typ ?? (type === DEFAULT_TYPE ? undefined : type);
}

/**
 * A length of time jose would read as seconds: a number is seconds already, and a
 * duration string is converted.
 *
 * @param value - Seconds, or a duration string.
 */
function seconds(value: number | string): number {
	return typeof value === "number" ? value : toSeconds(value as DurationString);
}

/**
 * Holds `auth_time` to `maxAuthAge` as OpenID Connect Core §3.1.3.7 asks of a relying party
 * that sent `max_age`: the claim must be present, and the authentication no older than the
 * window, give or take the clock tolerance.
 *
 * @param payload - The verified claims.
 * @param options - The caller's options; nothing is checked without `maxAuthAge`.
 * @throws {jose.errors.JWTClaimValidationFailed} Naming `auth_time` when it is absent or too old.
 */
function checkAuthAge(payload: jose.JWTPayload, options: JWT.VerifyOptions = {}): void {
	if (options.maxAuthAge === undefined) return;

	let authTime = payload.auth_time;
	if (typeof authTime !== "number") {
		throw new jose.errors.JWTClaimValidationFailed(
			'missing required "auth_time" claim',
			payload,
			"auth_time",
			"missing",
		);
	}

	let tolerance = options.clockTolerance === undefined ? 0 : seconds(options.clockTolerance);
	let now = Math.floor((options.currentDate ?? new Date()).getTime() / MS_PER_SECOND);
	if (authTime + seconds(options.maxAuthAge) >= now - tolerance) return;

	throw new jose.errors.JWTClaimValidationFailed(
		'"auth_time" claim is older than maxAuthAge allows',
		payload,
		"auth_time",
		"check_failed",
	);
}

/**
 * Attaches the protected header a token was read with, so a caller picks keys or computes
 * `at_hash` from the `alg` that was actually verified.
 *
 * @param token - The token built from the claims.
 * @param header - Its protected header.
 */
function withHeader<M extends JWT>(token: M, header: JWT.Header): M {
	(token as { protectedHeader: JWT.Header }).protectedHeader = header;
	return token;
}

/**
 * Whether a key handed to `signWith` is a JWK, told apart from a `CryptoKey` by the `kty`
 * member every JWK carries.
 *
 * @param key - What the caller passed.
 */
function isJwk(key: jose.CryptoKey | jose.JWK): key is jose.JWK {
	return "kty" in key;
}

/**
 * Turns whatever key `signWith` was given into one jose signs with. Text is an HMAC
 * secret under an `HS*` algorithm and a PKCS#8 PEM under any other, so the algorithm
 * alone settles how a string reads; a JWK's own `alg` must agree with it.
 *
 * @param key - The secret, PEM, JWK or `CryptoKey`.
 * @param alg - The algorithm the token is signed with.
 * @returns The key, plus the JWK's `kid` when it carried one.
 * @throws When the key cannot sign under `alg`.
 */
async function signingKeyFor(
	key: JWT.SignWithKey,
	alg: string,
): Promise<{ key: jose.CryptoKey | Uint8Array; kid?: string }> {
	let hmac = HMAC_ALGORITHMS.has(alg);

	if (typeof key === "string") {
		return { key: hmac ? ENCODER.encode(key) : await jose.importPKCS8(key, alg) };
	}

	if (key instanceof Uint8Array) {
		if (hmac) return { key };
		throw new TypeError(`${alg} signs with a private key, not a secret`);
	}

	if (!isJwk(key)) return { key };

	if (key.alg !== undefined && key.alg !== alg && EDWARDS_ALIASES[key.alg] !== alg) {
		throw new TypeError(`A JWK for ${key.alg} cannot sign with ${alg}`);
	}

	return { key: await jose.importJWK(key, alg), kid: key.kid };
}

/** How many distinct key lists keep their key set between calls. */
const KEY_SET_CACHE_SIZE = 32;

/**
 * Key sets built from key lists `verify` was handed, by the lists' serialized JWKs, so a list
 * passed on every request imports each key once while any change to a key builds a new set.
 */
const KEY_SETS = new Map<string, JWK.KeyResolver>();

/**
 * The local key set for keys given directly, reused while the keys serialize the same.
 *
 * @param keys - The keys the caller passed.
 */
function localKeySet(keys: JWK.VerificationKey[]): JWK.KeyResolver {
	let jwks = { keys: keys.map((candidate) => candidate.jwk) };
	let fingerprint: string;
	try {
		fingerprint = JSON.stringify(jwks);
	} catch {
		return createLocalKeySet(jwks);
	}

	let cached = KEY_SETS.get(fingerprint);
	if (cached) return cached;

	let created = createLocalKeySet(jwks);
	if (KEY_SETS.size >= KEY_SET_CACHE_SIZE) KEY_SETS.delete(KEY_SETS.keys().next().value as string);
	KEY_SETS.set(fingerprint, created);
	return created;
}

/**
 * Signs with a key `signWith` must first import: a PEM, a JWK or a `CryptoKey`.
 *
 * @param jwt - The token to sign.
 * @param key - The private key or secret.
 * @param options - The algorithm and any header parameters.
 */
async function signWithKey(
	jwt: JWT,
	key: JWT.SignWithKey,
	options: JWT.SignWithOptions,
): Promise<string> {
	let signing = await signingKeyFor(key, options.alg);
	let joseKey = signing.key as jose.CryptoKey;
	let header = signHeader(jwt, options.alg, signing.kid, options.header);
	let viaJose = () => new jose.SignJWT(jwt.payload).setProtectedHeader(header).sign(joseKey);
	return await (jws.sign(jwt.payload, header, signing.key, viaJose) ?? viaJose());
}

/**
 * The header `signWith` writes: the caller's parameters, then `alg`, then the class's `typ`
 * and the key's `kid` unless the caller set either, leaving out one set to `null`.
 *
 * @param jwt - The token, whose class names the default `typ`.
 * @param alg - The algorithm.
 * @param keyId - The signing JWK's `kid`, if it had one.
 * @param parameters - The caller's header parameters.
 */
function signHeader(
	jwt: JWT,
	alg: string,
	keyId: string | undefined,
	parameters: JWT.SignHeader | undefined,
): jose.JWTHeaderParameters {
	let type = (jwt.constructor as typeof JWT).type;
	if (parameters === undefined) {
		let header: jose.JWTHeaderParameters = { alg };
		if (type !== null) header.typ = type;
		if (keyId !== undefined && keyId !== null) header.kid = keyId;
		return header;
	}

	let { typ = type, kid = keyId, ...rest } = parameters;
	let header: jose.JWTHeaderParameters = { ...rest, alg };
	if (typ !== null) header.typ = typ;
	if (kid !== null && kid !== undefined) header.kid = kid;
	return header;
}

/**
 * Retries a key lookup under a token's other Ed25519 name when the first finds no
 * key, since a key set matches `alg` exactly and one published before or after the
 * rename names the key differently than the token does.
 *
 * @param resolver - The key set the token is verified against.
 */
function withEdwardsAliases(resolver: JWK.KeyResolver): JWK.KeyResolver {
	return async (header, token) => {
		try {
			return await resolver(header, token);
		} catch (error) {
			let alias = header.alg === undefined ? undefined : EDWARDS_ALIASES[header.alg];
			if (!alias || !(error instanceof jose.errors.JWKSNoMatchingKey)) throw error;
			return await resolver({ ...header, alg: alias }, token);
		}
	};
}

/** Claims that may be written as a length of time from now. */
const RELATIVE_CLAIMS = ["exp", "iat", "nbf"] as const;

/**
 * Resolves any claim written as a length of time into the instant it names.
 * A duration is measured from now, so `exp: "1h"` is an hour from now, and a
 * number stays seconds since the epoch; the claim set copies only when needed.
 *
 * @param payload - The claims as written.
 * @returns The claims with every time claim as seconds since the epoch.
 */
function resolveRelativeClaims(payload: JWT.PayloadInput): JWT.Payload {
	if (
		typeof payload.exp !== "string" &&
		typeof payload.iat !== "string" &&
		typeof payload.nbf !== "string"
	) {
		return payload as JWT.Payload;
	}

	let relative = RELATIVE_CLAIMS.filter((claim) => typeof payload[claim] === "string");
	let resolved = { ...payload } as JWT.Payload;
	let now = Math.floor(Date.now() / MS_PER_SECOND);

	for (let claim of relative) resolved[claim] = now + toSeconds(payload[claim] as DurationString);

	return resolved;
}

/**
 * A JWT payload, with the registered claims exposed as typed accessors.
 *
 * Subclass it to add accessors for claims beyond the registered set; an
 * instance proxies to `payload`, so an accessor-less claim still reads by name.
 *
 * @example
 * class IdToken extends JWT {
 * 	override get subject() {
 * 		return this.parser.string("sub"); // required here, so `string` not `string | null`
 * 	}
 *
 * 	get email() {
 * 		return this.parser.string("email");
 * 	}
 * }
 */
export class JWT implements jose.JWTPayload {
	/**
	 * The `typ` header this class signs with. A subclass naming its own media type
	 * (`static override type = "at+jwt"`) is explicitly typed per RFC 8725: `verify`
	 * on it refuses a token of any other type, so one kind never passes as another.
	 *
	 * @default "JWT"
	 */
	static type: string = DEFAULT_TYPE;

	/** The raw claim set, readable whole for callers that want the payload itself. */
	readonly payload: JWT.Payload;

	/** Type-checked reads over `payload`, for the accessors a subclass defines. */
	protected parser: ObjectParser;

	/**
	 * The protected header the token was verified or decoded with, for its `alg`, `kid`
	 * and `typ`; `null` on a token built in memory, which has no header until it is signed.
	 */
	readonly protectedHeader: JWT.Header | null = null;

	/**
	 * Any claim, by name, for the ones no accessor covers.
	 *
	 * Required to satisfy `jose.JWTPayload`, and it is what the proxy below fills in.
	 */
	[propName: string]: unknown;

	/**
	 * Wraps a claim set in a proxy: a claim with no accessor still reads through
	 * to the payload, and assigning an unknown property lands there too, so a
	 * missing claim answers `null` and callers can test for it directly.
	 *
	 * @param payload - The claims, defaulting to an empty set so a token can be built
	 *   up through the setters.
	 * @example
	 * let jwt = new JWT({ sub: "user-123" });
	 * jwt.subject; // "user-123"
	 */
	constructor(payload: JWT.PayloadInput = {}) {
		this.payload = resolveRelativeClaims(payload);
		this.parser = new ObjectParser(this.payload);

		return new Proxy(this, JWT.#proxyHandler);
	}

	/**
	 * The traps every instance's proxy shares: a claim with no accessor reads through to the
	 * payload and answers `null` when absent, and assigning an unknown property writes the claim.
	 */
	static #proxyHandler: ProxyHandler<JWT> = {
		get(self, prop) {
			if (prop in self) return Reflect.get(self, prop);
			if (typeof prop === "string" && self.parser.has(prop)) return self.parser.get(prop);
			return null;
		},

		set(self, prop, value) {
			if (prop in self) return Reflect.set(self, prop, value);
			if (typeof prop === "string") {
				self.payload[prop] = value;
				return true;
			}
			return Reflect.set(self, prop, value);
		},
	};

	/**
	 * The `aud` claim: who the token is for.
	 *
	 * @returns One audience, several, or `null` when the claim is absent or malformed.
	 */
	get audience(): string | string[] | null {
		if (!this.parser.has("aud")) return null;
		let value = this.parser.get("aud");
		if (typeof value === "string") return value;
		if (Array.isArray(value)) return value as string[];
		return null;
	}

	/** @param value - The audience to set, or `null` to drop the claim. */
	set audience(value: string | string[] | null) {
		this.payload.aud = value ?? undefined;
	}

	/**
	 * The `exp` claim, as stored.
	 *
	 * @returns The raw claim value, or `null` when the token does not expire.
	 */
	get expirationTime(): number | null {
		if (this.parser.has("exp")) return this.parser.number("exp");
		return null;
	}

	/** @param value - The expiration to set, or `null` to drop the claim. */
	set expirationTime(value: number | null) {
		this.payload.exp = value ?? undefined;
	}

	/**
	 * How many seconds are left before the token expires.
	 *
	 * Counted in the seconds RFC 7519 stores `exp` in, so the number is a length of
	 * time and goes negative once the token is past its expiry.
	 *
	 * @returns The seconds until `exp`, or `null` when the claim is absent.
	 */
	get expiresIn(): number | null {
		if (this.expirationTime === null) return null;
		return this.expirationTime - Math.floor(Date.now() / MS_PER_SECOND);
	}

	/**
	 * The expiration as a `Date`.
	 *
	 * @returns The expiry, or `null` when the token does not expire.
	 */
	get expiresAt(): Date | null {
		if (this.expirationTime === null) return null;
		return new Date(this.expirationTime * MS_PER_SECOND);
	}

	/**
	 * Whether the token is past its expiry, by this class's reading of `exp`.
	 *
	 * A convenience for display and for cache decisions. `JWT.verify` is what enforces
	 * `exp`, against the units the RFC defines.
	 *
	 * @returns `false` for a token with no `exp`, since nothing says it has expired.
	 */
	get expired(): boolean {
		if (this.expiresIn === null) return false;
		return this.expiresIn <= 0;
	}

	/**
	 * The `iat` claim: when the token was issued.
	 *
	 * @returns The issuance time, or `null` when the claim is absent.
	 */
	get issuedAt(): Date | null {
		if (this.parser.has("iat")) return new Date(this.parser.number("iat") * MS_PER_SECOND);
		return null;
	}

	/** @param value - The issuance time to set, or `null` to drop the claim. */
	set issuedAt(value: Date | null) {
		this.payload.iat = value ? Math.floor(value.getTime() / MS_PER_SECOND) : undefined;
	}

	/**
	 * The `iss` claim: who issued the token.
	 *
	 * @returns The issuer, or `null` when the claim is absent.
	 */
	get issuer(): string | null {
		if (this.parser.has("iss")) return this.parser.string("iss");
		return null;
	}

	/** @param value - The issuer to set, or `null` to drop the claim. */
	set issuer(value: string | null) {
		this.payload.iss = value ?? undefined;
	}

	/**
	 * The `jti` claim: the token's unique identifier.
	 *
	 * @returns The identifier, or `null` when the claim is absent.
	 */
	get id(): string | null {
		if (this.parser.has("jti")) return this.parser.string("jti");
		return null;
	}

	/** @param value - The identifier to set, or `null` to drop the claim. */
	set id(value: string | null) {
		this.payload.jti = value ?? undefined;
	}

	/**
	 * The `nbf` claim: when the token starts being valid.
	 *
	 * @returns The start of validity, or `null` when the claim is absent.
	 */
	get notBefore(): Date | null {
		if (this.parser.has("nbf")) return new Date(this.parser.number("nbf") * MS_PER_SECOND);
		return null;
	}

	/** @param value - The start of validity to set, or `null` to drop the claim. */
	set notBefore(value: Date | null) {
		this.payload.nbf = value ? Math.floor(value.getTime() / MS_PER_SECOND) : undefined;
	}

	/**
	 * The `sub` claim: who the token is about.
	 *
	 * @returns The subject, or `null` when the claim is absent.
	 */
	get subject(): string | null {
		if (this.parser.has("sub")) return this.parser.string("sub");
		return null;
	}

	/** @param value - The subject to set, or `null` to drop the claim. */
	set subject(value: string | null) {
		this.payload.sub = value ?? undefined;
	}

	/**
	 * Signs this token.
	 *
	 * @param algorithm - Algorithm to sign with; also selects the key.
	 * @param jwks - Candidate keys, newest first.
	 * @returns The compact-serialized token.
	 * @example
	 * let signed = await token.sign(JWK.Algorithm.ES256, await JWK.signingKeys(storage));
	 */
	sign(algorithm: JWK.Algorithm, jwks: JWK.SigningKey[]): Promise<string> {
		return JWT.sign(this, algorithm, jwks);
	}

	/**
	 * Signs with a key pair's own algorithm, carrying the pair's public half in the `jwk`
	 * header (RFC 7515 §4.1.3) in place of a `kid`, for a token whose verifier learns the
	 * key from the token itself, as with an RFC 9449 DPoP proof.
	 *
	 * @param keyPair - The pair to sign with; only its public members reach the header.
	 * @returns The compact-serialized token.
	 * @example
	 * let proof = await new DPoPProof({ htm: "POST", htu, iat: 0, jti }).signEmbedded(keyPair);
	 */
	signEmbedded(keyPair: JWT.EmbeddableKey): Promise<string> {
		return JWT.signEmbedded(this, keyPair);
	}

	/**
	 * Signs this token with a key the caller already holds: an HMAC secret, a PKCS#8 PEM,
	 * a JWK or a `CryptoKey`, as `client_secret_jwt`, `private_key_jwt` and JAR request
	 * objects need. The header is the class's `typ`, the JWK's `kid`, and `options.header`.
	 *
	 * @param key - The secret or private key.
	 * @param options - The algorithm and any header parameters.
	 * @returns The compact-serialized token.
	 * @example
	 * let assertion = await new JWT({ iss: clientId, sub: clientId, aud, jti, exp: "1m" }).signWith(clientSecret, { alg: "HS256" });
	 */
	signWith(key: JWT.SignWithKey, options: JWT.SignWithOptions): Promise<string> {
		return JWT.signWith(this, key, options);
	}

	/**
	 * The claims a subclass exposes, as a plain object.
	 *
	 * Reads the getters declared directly on the instance's own prototype, so what
	 * comes out is the subclass's view of the token: the claims it models.
	 *
	 * @returns Each own getter's name mapped to its value.
	 */
	toJSON(): Record<string, unknown> {
		let descriptors = Object.getOwnPropertyDescriptors(Object.getPrototypeOf(this));
		let keys = Object.keys(descriptors).filter(
			(key) => typeof descriptors[key]?.get === "function",
		);

		return keys.reduce<Record<string, unknown>>((acc, key) => {
			acc[key] = this[key];
			return acc;
		}, {});
	}

	/**
	 * Signs a token with the first key matching the algorithm.
	 *
	 * The keys arrive newest first, so the newest signs while older ones stay
	 * published to verify what they already signed, keyed by the `kid` header. The
	 * `typ` header is the token class's {@link JWT.type}.
	 *
	 * @param jwt - The token to sign.
	 * @param algorithm - Algorithm to sign with; also selects the key.
	 * @param jwks - Candidate keys, newest first.
	 * @returns The compact-serialized token.
	 * @throws When no key in the set was generated for that algorithm.
	 */
	static sign(jwt: JWT, algorithm: JWK.Algorithm, jwks: JWK.SigningKey[]): Promise<string> {
		let key = jwks.find((candidate) => candidate.alg === algorithm);
		if (!key) throw new Error(`No key available to sign JWT with algorithm ${algorithm}`);

		let header = { alg: algorithm, typ: (jwt.constructor as typeof JWT).type, kid: key.id };
		let viaJose = () => new jose.SignJWT(jwt.payload).setProtectedHeader(header).sign(key.private);
		return Promise.resolve(jws.sign(jwt.payload, header, key.private, viaJose) ?? viaJose());
	}

	/**
	 * Signs a token with a key the caller already holds. Text is an HMAC secret under an
	 * `HS*` algorithm and a PKCS#8 PEM under any other; a JWK's `alg`, when present, must
	 * match. A header `typ` or `kid` of `null` leaves that parameter out.
	 *
	 * @param jwt - The token to sign.
	 * @param key - The secret or private key.
	 * @param options - The algorithm and any header parameters.
	 * @returns The compact-serialized token.
	 * @throws When the key cannot sign under the algorithm.
	 * @example
	 * await JWT.signWith(request, privateJwk, { alg: "PS256", header: { typ: "oauth-authz-req+jwt" } });
	 */
	static signWith(jwt: JWT, key: JWT.SignWithKey, options: JWT.SignWithOptions): Promise<string> {
		let { alg } = options;
		if (typeof key !== "string" || !HMAC_ALGORITHMS.has(alg)) return signWithKey(jwt, key, options);
		let header = signHeader(jwt, alg, undefined, options.header);
		let viaJose = () =>
			new jose.SignJWT(jwt.payload).setProtectedHeader(header).sign(ENCODER.encode(key));
		try {
			return Promise.resolve(jws.sign(jwt.payload, header, key, viaJose) ?? viaJose());
		} catch (error) {
			return Promise.reject(error);
		}
	}

	/**
	 * Signs a token with the key pair's own algorithm and its public JWK in the header.
	 *
	 * @param jwt - The token to sign.
	 * @param keyPair - The pair to sign with.
	 * @returns The compact-serialized token.
	 */
	static signEmbedded(jwt: JWT, keyPair: JWT.EmbeddableKey): Promise<string> {
		let header = {
			alg: keyPair.alg,
			typ: (jwt.constructor as typeof JWT).type,
			jwk: publicJwk(keyPair.jwk),
		};
		let viaJose = () =>
			new jose.SignJWT(jwt.payload).setProtectedHeader(header).sign(keyPair.private);
		return Promise.resolve(jws.sign(jwt.payload, header, keyPair.private, viaJose) ?? viaJose());
	}

	/**
	 * Verifies a token against the public key its own `jwk` header carries, answering the
	 * key beside the token so the caller can hold it to a binding, such as the `cnf.jkt`
	 * thumbprint a DPoP-bound access token names. A header carrying a private key fails.
	 *
	 * @param token - The compact-serialized token.
	 * @param options - Expected algorithms, clock tolerance, `typ`, and so on.
	 * @returns The verified token and the public JWK it was signed under.
	 * @throws When the header has no usable public key, or a check on the token fails.
	 * @example
	 * let { token: proof, jwk } = await DPoPProof.verifyEmbedded(header, { algorithms });
	 */
	static async verifyEmbedded<M extends JWT>(
		this: (new (payload: JWT.Payload) => M) & Pick<typeof JWT, "type">,
		token: string,
		options?: JWT.VerifyOptions,
	): Promise<JWT.Embedded<M>> {
		let checks = options ?? NO_OPTIONS;
		let algorithms = acceptedAlgorithms(checks.algorithms);
		let typ = expectedType(this.type, checks);
		let result = await jws.verify(token, jose.EmbeddedJWK, checks, algorithms, typ);
		checkAuthAge(result.payload, options);

		let jwk = publicJwk(result.protectedHeader.jwk ?? {});
		return { token: withHeader(new this(result.payload), result.protectedHeader), jwk };
	}

	/**
	 * Verifies a token and returns it as an instance of the class this was called on.
	 *
	 * The key is picked by the token's `kid`. `algorithms` defaults to every asymmetric one,
	 * so HMAC needs listing (OIDC Core §10.1 keys it with the client secret's UTF-8 bytes)
	 * and `none` is always refused. An explicitly typed class requires its `typ`.
	 *
	 * @param token - The compact-serialized token.
	 * @param jwks - The keys themselves, a resolver from `JWK.importLocal` /
	 *   `JWK.importRemote`, or an HMAC secret as text or bytes. Keys given directly are
	 *   wrapped into a local key set, so they go through the same per-token `kid` selection.
	 * @param options - Expected issuer, audience, algorithms, clock tolerance, and so on.
	 * @returns The verified token, its `protectedHeader` set.
	 * @throws When the set offers no key for the token, or when a check on it fails.
	 * @example
	 * let idToken = await IdToken.verify(raw, keys, {
	 * 	issuer,
	 * 	audience: clientId,
	 * 	algorithms: [JWK.Algorithm.ES256],
	 * });
	 */
	static async verify<M extends JWT>(
		this: (new (payload: JWT.Payload) => M) & Pick<typeof JWT, "type">,
		token: string,
		jwks: JWT.VerificationInput,
		options?: JWT.VerifyOptions,
	): Promise<M> {
		if (Array.isArray(jwks) && jwks.length === 0) {
			throw new Error("No key available to verify JWT");
		}

		let checks = options ?? NO_OPTIONS;
		let algorithms = acceptedAlgorithms(checks.algorithms);
		let typ = expectedType(this.type, checks);
		let result: jws.Verified;

		if (typeof jwks === "string" || jwks instanceof Uint8Array) {
			result = await jws.verify(token, jwks, checks, algorithms, typ);
		} else {
			let key = Array.isArray(jwks) ? localKeySet(jwks) : jwks;
			let resolver = withEdwardsAliases(key);
			result = await jws.verify(token, resolver, checks, algorithms, typ, lookupOf(key));
		}

		checkAuthAge(result.payload, options);
		return withHeader(new this(result.payload), result.protectedHeader);
	}

	/**
	 * Reads a token's claims as the token presents them, prior to verification.
	 *
	 * Use it to decide how to verify a token — reading `iss` or the header's `kid` to pick a
	 * JWKS, for instance — and let `verify` be what every decision about the request rests on.
	 *
	 * @param token - The compact-serialized token.
	 * @returns The decoded token, as an instance of the class this was called on, with its
	 *   `protectedHeader` set.
	 * @throws {MalformedJWTError} When the token has the wrong number of segments, a segment
	 *   that is not base64url, or a header or claim set that is not a JSON object.
	 */
	static decode<M extends JWT>(this: new (payload: JWT.Payload) => M, token: string): M {
		let decoded = jws.decodeCompact(token);
		if (decoded) return withHeader(new this(decoded.payload), decoded.header);

		let payload: jose.JWTPayload;
		let header: JWT.Header;

		try {
			payload = jose.decodeJwt(token);
			header = jose.decodeProtectedHeader(token);
		} catch (error) {
			let message = error instanceof Error ? error.message : String(error);
			throw new MalformedJWTError(`Malformed JWT: ${message}`, { cause: error });
		}

		return withHeader(new this(payload), header);
	}
}

export namespace JWT {
	/** A JWT claim set, with every time claim as the seconds since the epoch. */
	export type Payload = jose.JWTPayload;

	/**
	 * A claim set as it may be written, where a time claim can be a length of time.
	 *
	 * `exp: "1h"` is an hour from the moment the token is built; a number stays
	 * seconds since the epoch. Either way, `payload` holds the resolved seconds.
	 */
	export type PayloadInput = Omit<Payload, "exp" | "iat" | "nbf"> & {
		exp?: number | DurationString;
		iat?: number | DurationString;
		nbf?: number | DurationString;
	};

	/** A token's protected header: `alg`, `kid`, `typ` and whatever else it carries. */
	export type Header = jose.ProtectedHeaderParameters;

	/** An HMAC secret, as text (keyed with its UTF-8 bytes) or as the bytes themselves. */
	export type Secret = string | Uint8Array;

	/** What `JWT.verify` checks a signature against. */
	export type VerificationInput = JWK.VerificationKeys | Secret;

	/**
	 * A key `signWith` accepts: an HMAC secret, a PKCS#8 PEM, a JWK (private for an
	 * asymmetric algorithm, `oct` for HMAC) or a `CryptoKey`.
	 */
	export type SignWithKey = Secret | jose.JWK | jose.CryptoKey;

	/** Header parameters `signWith` writes beside `alg`. */
	export interface SignHeader {
		/** The media type; the class's {@link JWT.type} when left out, omitted when `null`. */
		typ?: string | null;
		/** The key id; a JWK key's own `kid` when left out, omitted when `null`. */
		kid?: string | null;
		[parameter: string]: unknown;
	}

	/** How `signWith` signs. */
	export interface SignWithOptions {
		alg: JWK.Algorithm | typeof LEGACY_EDDSA;
		header?: SignHeader;
	}

	/**
	 * The checks `JWT.verify` can be asked to run beyond the signature: jose's `issuer`,
	 * `audience` (one or several), `clockTolerance`, `maxTokenAge`, `requiredClaims`,
	 * `subject`, `typ` and `currentDate`, plus an OIDC `max_age` check on `auth_time`.
	 */
	export interface VerifyOptions extends jose.JWTVerifyOptions {
		/**
		 * The `max_age` sent on the authorization request: `auth_time` must be present and
		 * no older than this, in seconds or as a duration string, give or take `clockTolerance`.
		 */
		maxAuthAge?: number | DurationString;
	}

	/** A key pair that signs with its public half embedded: `JWK.KeyPair` satisfies it. */
	export interface EmbeddableKey {
		/** Algorithm the pair was generated for, written as the header's `alg`. */
		alg: string;
		/** The private half. */
		private: jose.CryptoKey;
		/** The public half, whose public members become the header's `jwk`. */
		jwk: jose.JWK;
	}

	/**
	 * A token verified against the key its header carried.
	 *
	 * @template M - The token class it was verified as.
	 */
	export interface Embedded<M extends JWT> {
		token: M;
		/** The public members of the key the token was signed under. */
		jwk: jose.JWK;
	}
}
