/**
 * Compact JWS verification, signing and decoding for the tokens servers handle on every
 * request, answering exactly what jose answers: the common shapes run here on the runtime's
 * fastest primitives, and any token, key or option outside them goes to jose itself.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import * as jose from "jose";

import platform from "#platform/signature";

import type { SignatureAlgorithm, SignatureKey, SignaturePlatform } from "../platform/types.js";

import type { KeyLookup } from "./key-set.js";

import { ALGORITHMS } from "./algorithms.js";

/** The smallest RSA modulus jose signs or verifies with, in bits. */
const MIN_RSA_BITS = 2048;

/**
 * Whether a value is a plain object, by jose's own test: an `[object Object]` whose
 * prototype is `null` or `Object.prototype`.
 *
 * @param value - Anything.
 */
function isObject(value: unknown): value is Record<string, unknown> {
	if (typeof value !== "object" || value === null) return false;
	if (Object.getPrototypeOf(value) === Object.prototype && !(Symbol.toStringTag in value)) {
		return true;
	}
	if (Object.prototype.toString.call(value) !== "[object Object]") return false;
	let prototype = Object.getPrototypeOf(value) as object | null;
	return prototype === null || Object.getPrototypeOf(prototype) === null;
}

/**
 * A segment decoded and parsed as a JSON object, as jose reads a header or claim set.
 *
 * @param text - The encoded segment.
 * @returns The object, or `undefined` where jose would refuse it.
 */
function parseObject(text: string): Record<string, unknown> | undefined {
	let decoded = platform.text(text);
	if (decoded === undefined) return undefined;
	let parsed: unknown;
	try {
		parsed = JSON.parse(decoded);
	} catch {
		return undefined;
	}
	return isJsonObject(parsed) ? parsed : undefined;
}

/**
 * Whether a value `JSON.parse` returned is a plain object: the parser builds every object
 * with `Object.prototype`, so jose's test reduces to ruling out `null` and arrays.
 *
 * @param value - What `JSON.parse` returned.
 */
function isJsonObject(value: unknown): value is Record<string, unknown> {
	return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** How many header segments keep their parsed form between calls. */
const PARSED_HEADER_CACHE_SIZE = 64;

/** Headers recently parsed, by segment, each holding only primitive values. */
const PARSED_HEADERS = new Map<string, Record<string, unknown>>();

/**
 * A header segment parsed as a JSON object, from a cache for the headers an issuer repeats
 * on every token; each call answers its own copy, so a caller's changes stay its own.
 *
 * @param segment - The encoded header.
 * @returns The header, or `undefined` where jose would refuse it.
 */
function parseHeader(segment: string): Record<string, unknown> | undefined {
	let cached = PARSED_HEADERS.get(segment);
	if (cached) return { ...cached };

	let header = parseObject(segment);
	if (!header) return undefined;
	for (let name in header) {
		let value = header[name];
		if (typeof value === "object" && value !== null) return header;
	}
	if (PARSED_HEADERS.size >= PARSED_HEADER_CACHE_SIZE) {
		PARSED_HEADERS.delete(PARSED_HEADERS.keys().next().value as string);
	}
	PARSED_HEADERS.set(segment, { ...header });
	return header;
}

/**
 * Whether a key is one this module signs or verifies with under `algorithm`, by every check
 * jose makes before calling Web Crypto: a non-empty secret for HMAC, or a `CryptoKey` of the
 * right type, algorithm, curve and usage, with an RSA modulus of at least 2048 bits.
 *
 * @param algorithm - The algorithm.
 * @param key - What the caller or resolver handed over.
 * @param usage - What the key is for.
 */
function usable(
	algorithm: SignatureAlgorithm,
	key: unknown,
	usage: "sign" | "verify",
): key is SignatureKey {
	let secret = algorithm.kind === "hmac";
	if (key instanceof Uint8Array || typeof key === "string") return secret && key.length > 0;
	if ((key as { [Symbol.toStringTag]?: unknown } | null)?.[Symbol.toStringTag] !== "CryptoKey") {
		return false;
	}

	let cryptoKey = key as CryptoKey;
	let type = "secret";
	if (!secret) type = usage === "sign" ? "private" : "public";
	if (cryptoKey.type !== type || !cryptoKey.usages.includes(usage)) return false;

	let expected = algorithm.key;
	let actual = cryptoKey.algorithm as KeyAlgorithm & {
		hash?: { name?: string };
		namedCurve?: string;
		modulusLength?: number;
	};
	if (actual.name !== expected.name) return false;
	if (expected.hash !== undefined && actual.hash?.name !== expected.hash) return false;
	if (expected.namedCurve !== undefined && actual.namedCurve !== expected.namedCurve) return false;
	if (algorithm.kind === "rsa" || algorithm.kind === "pss") {
		return typeof actual.modulusLength === "number" && actual.modulusLength >= MIN_RSA_BITS;
	}
	return true;
}

/**
 * Whether every option has the type jose documents, so a check that fails throws the error
 * this module recreates; any other value goes to jose, whose own code raises its error.
 *
 * @param options - The caller's options.
 * @param algorithms - The accepted algorithms.
 * @param typ - The `typ` the token must carry, if any.
 */
function ordinary(options: jose.JWTVerifyOptions, algorithms: string[], typ: unknown): boolean {
	for (let alg of algorithms) if (typeof alg !== "string") return false;
	let { currentDate, requiredClaims, audience } = options;
	if (currentDate !== undefined && !(currentDate instanceof Date)) return false;
	if (requiredClaims !== undefined && !Array.isArray(requiredClaims)) return false;
	if (audience !== undefined && typeof audience !== "string" && !Array.isArray(audience))
		return false;
	return typ === undefined || typeof typ === "string";
}

/** What `verify` answers: the claims and the protected header they arrived under. */
export interface Verified {
	payload: jose.JWTPayload;
	protectedHeader: jose.ProtectedHeaderParameters;
}

/** A key, a secret, or a resolver that picks one from a token's header. */
export type VerificationKey = jose.CryptoKey | Uint8Array | jose.JWTVerifyGetKey;

/**
 * Verifies a compact JWT with exactly jose's checks, in jose's order, and jose's errors.
 * Tokens with a `crit` header, keys other than a usable `CryptoKey` or secret, and every
 * failure but a wrong signature or a failed claim check are answered by jose itself.
 *
 * @param token - The compact token.
 * @param key - The key, secret or resolver.
 * @param options - jose's verify options; its `algorithms` and `typ` are read from the next two.
 * @param algorithms - The algorithms the token may use.
 * @param typ - The `typ` the token must carry, if any.
 * @param lookup - Answers a key the resolver already resolved, sparing its promise.
 * @returns The claims and protected header.
 * @throws What jose throws for the same token, key and options.
 */
export function verify(
	token: string,
	key: VerificationKey | string,
	options: jose.JWTVerifyOptions,
	algorithms: string[],
	typ: string | undefined,
	lookup?: KeyLookup,
): Verified | Promise<Verified> {
	if (typeof token !== "string") return viaJose(token, key, options, algorithms, typ);
	let first = token.indexOf(".");
	let second = token.indexOf(".", first + 1);
	if (first < 0 || second < 0 || token.indexOf(".", second + 1) >= 0) {
		return viaJose(token, key, options, algorithms, typ);
	}
	if (!ordinary(options, algorithms, typ)) return viaJose(token, key, options, algorithms, typ);

	let header = parseHeader(token.slice(0, first));
	if (!header || header.crit !== undefined) return viaJose(token, key, options, algorithms, typ);
	let alg = header.alg;
	if (typeof alg !== "string" || !alg || !algorithms.includes(alg)) {
		return viaJose(token, key, options, algorithms, typ);
	}

	let request: Request = { token, first, second, header, key, options, algorithms, typ };
	if (typeof key !== "function") return check(request, key);
	let resolved = lookup?.(header as jose.JWSHeaderParameters);
	return resolved === undefined ? resolveAndCheck(request, key) : check(request, resolved);
}

/** One verification in progress: the token, where its segments split, and what it is held to. */
interface Request {
	token: string;
	first: number;
	second: number;
	header: Record<string, unknown>;
	key: unknown;
	options: jose.JWTVerifyOptions;
	algorithms: string[];
	typ: string | undefined;
}

/**
 * Asks the caller's resolver for the key, with jose's arguments, then checks the token.
 *
 * @param request - The verification.
 * @param resolver - The caller's resolver.
 */
async function resolveAndCheck(
	request: Request,
	resolver: jose.JWTVerifyGetKey,
): Promise<Verified> {
	let { token, first, second, header } = request;
	let parts = {
		payload: token.slice(first + 1, second),
		signature: token.slice(second + 1),
		protected: token.slice(0, first),
	};
	let resolved = await resolver(header as jose.CompactJWSHeaderParameters, parts);
	return await check(request, resolved);
}

/**
 * Checks the signature with the resolved key, synchronously where the runtime's primitive is.
 *
 * @param request - The verification.
 * @param resolved - The key or secret.
 */
function check(request: Request, resolved: unknown): Verified | Promise<Verified> {
	let { token, first, second, header } = request;
	let algorithm = ALGORITHMS.get(header.alg as string);
	if (!algorithm || !usable(algorithm, resolved, "verify")) return fallback(request, resolved);

	let encodedPayload = token.slice(first + 1, second);
	if (!platform.ascii(encodedPayload)) return fallback(request, resolved);
	let signature = platform.bytes(token.slice(second + 1));
	if (!signature) return fallback(request, resolved);

	let verdict = platform.verify(algorithm, resolved, token.slice(0, second), signature);
	if (typeof verdict === "boolean" || verdict === null) {
		return conclude(request, resolved, verdict, encodedPayload);
	}
	return verdict.then((verified) => conclude(request, resolved, verified, encodedPayload));
}

/**
 * Turns the signature's verdict into jose's answer: its error for a wrong signature, then the
 * claims, checked.
 *
 * @param request - The verification.
 * @param resolved - The key or secret.
 * @param verified - The verdict, or `null` where the runtime refused the call.
 * @param encodedPayload - The payload segment.
 */
function conclude(
	request: Request,
	resolved: unknown,
	verified: boolean | null,
	encodedPayload: string,
): Verified | Promise<Verified> {
	if (verified === null) return fallback(request, resolved);
	if (!verified) throw new jose.errors.JWSSignatureVerificationFailed();
	let text = platform.text(encodedPayload);
	if (text === undefined) return fallback(request, resolved);

	let payload: unknown;
	try {
		payload = JSON.parse(text);
	} catch {
		return fallback(request, resolved);
	}
	if (!isJsonObject(payload)) return fallback(request, resolved);

	validateClaims(request.header, payload, request.options, request.typ);
	return { payload, protectedHeader: request.header as jose.ProtectedHeaderParameters };
}

/**
 * Hands a verification jose's code must answer to jose, once the key is known.
 *
 * @param request - The verification.
 * @param resolved - The key or secret.
 */
function fallback(request: Request, resolved: unknown): Promise<Verified> {
	let { token, key, options, algorithms, typ } = request;
	return viaResolved(token, key, resolved, options, algorithms, typ);
}

/** Encodes a text secret into the bytes jose keys HMAC with. */
const ENCODER = new TextEncoder();

/**
 * Verifies with jose, for every token, key or option outside what this module handles, so
 * the caller sees exactly jose's answer.
 *
 * @param token - The token.
 * @param key - The key or resolver, or a text secret jose is handed as its UTF-8 bytes.
 * @param options - The options.
 * @param algorithms - The accepted algorithms.
 * @param typ - The required `typ`.
 */
async function viaJose(
	token: unknown,
	key: unknown,
	options: jose.JWTVerifyOptions,
	algorithms: string[],
	typ: string | undefined,
): Promise<Verified> {
	let joseKey = typeof key === "string" ? ENCODER.encode(key) : key;
	let joseOptions = { ...options, algorithms, typ };
	return (await jose.jwtVerify(token as string, joseKey as Uint8Array, joseOptions)) as Verified;
}

/**
 * Verifies with jose once the key is known: a resolver's answer reaches jose through a
 * resolver of its own, so the caller's is consulted once and jose judges the key exactly as
 * it would have; a key given directly goes to jose as given.
 *
 * @param token - The token.
 * @param key - The key or resolver the caller passed.
 * @param resolved - What the caller's resolver answered, or the key itself.
 * @param options - The options.
 * @param algorithms - The accepted algorithms.
 * @param typ - The required `typ`.
 */
async function viaResolved(
	token: string,
	key: unknown,
	resolved: unknown,
	options: jose.JWTVerifyOptions,
	algorithms: string[],
	typ: string | undefined,
): Promise<Verified> {
	if (typeof key !== "function") return await viaJose(token, key, options, algorithms, typ);
	let answer = () => resolved as jose.CryptoKey;
	return (await jose.jwtVerify(token, answer, { ...options, algorithms, typ })) as Verified;
}

/** Seconds per unit in a duration string, keyed by the unit's first letter. */
const MULTIPLIERS: Record<string, number> = {
	s: 1,
	m: 60,
	h: 3600,
	d: 86_400,
	w: 604_800,
	y: 31_557_600,
};

/** The duration strings jose reads, such as `"30s"`, `"2 hours"` or `"1d ago"`. */
const DURATION =
	/^(\+|-)? ?(\d+|\d+\.\d+) ?(seconds?|secs?|s|minutes?|mins?|m|hours?|hrs?|h|days?|d|weeks?|w|years?|yrs?|y)(?: (ago|from now))?$/i;

/** The `reason` jose gives a claim whose value fails a check. */
const CHECK_FAILED = "check_failed";

/**
 * Seconds in a duration string, by jose's reading.
 *
 * @param text - The duration.
 * @throws {TypeError} Named as jose names it, for anything jose refuses.
 */
function secs(text: unknown): number {
	let matched = typeof text === "string" ? DURATION.exec(text) : null;
	if (!matched || (matched[4] && matched[1])) throw new TypeError("Invalid time period format");
	let value = Number.parseFloat(matched[2] ?? "");
	let unit = (matched[3] ?? "").charAt(0).toLowerCase();
	let seconds = Math.round(value * (MULTIPLIERS[unit] ?? Number.NaN));
	if (!Number.isFinite(seconds)) throw new TypeError("Invalid time period format");
	return matched[1] === "-" || matched[4] === "ago" ? -seconds : seconds;
}

/**
 * @param label - What the value is, for the error.
 * @param input - A number that must be finite.
 * @throws {TypeError} For a non-finite number.
 */
function finite(label: string, input: number): number {
	if (!Number.isFinite(input)) throw new TypeError(`Invalid ${label} input`);
	return input;
}

/**
 * A `typ` value with its `application/` prefix restored, compared case-insensitively.
 *
 * @param value - The media type, with or without the prefix.
 */
function normalizeTyp(value: string): string {
	let normalized = value.toLowerCase();
	return value.includes("/") ? normalized : `application/${normalized}`;
}

/**
 * A registered time claim that must be a number when present.
 *
 * @param claims - The claim set.
 * @param claim - The claim.
 * @param required - Whether a missing claim fails too.
 * @throws {jose.errors.JWTClaimValidationFailed} When it is not a number.
 */
function numericDate(
	claims: Record<string, unknown>,
	claim: string,
	required: boolean,
): number | undefined {
	let value = claims[claim];
	if (value === undefined && !required) return undefined;
	if (typeof value !== "number") {
		throw new jose.errors.JWTClaimValidationFailed(
			`"${claim}" claim must be a number`,
			claims,
			claim,
			"invalid",
		);
	}
	return value;
}

/**
 * @param claims - The claim set.
 * @param claim - The claim whose value failed.
 */
function unexpected(claims: Record<string, unknown>, claim: string): never {
	throw new jose.errors.JWTClaimValidationFailed(
		`unexpected "${claim}" claim value`,
		claims,
		claim,
		CHECK_FAILED,
	);
}

/**
 * Requires a claim, checked in jose's order: `iss`, `sub`, `aud`, `iat`, then the required
 * claims from last to first, so the first missing one is the one jose names.
 *
 * @param claims - The claim set.
 * @param claim - The claim that must be present.
 * @throws {jose.errors.JWTClaimValidationFailed} When it is absent.
 */
function present(claims: Record<string, unknown>, claim: string): void {
	if (Object.hasOwn(claims, claim)) return;
	throw new jose.errors.JWTClaimValidationFailed(
		`missing required "${claim}" claim`,
		claims,
		claim,
		"missing",
	);
}

/**
 * Whether the token's audience names one the caller accepts.
 *
 * @param claim - The `aud` claim.
 * @param accepted - The audiences the caller accepts.
 */
function audiencePresent(claim: unknown, accepted: string[]): boolean {
	if (typeof claim === "string") return accepted.includes(claim);
	if (Array.isArray(claim)) return accepted.some((audience) => claim.includes(audience));
	return false;
}

/**
 * Runs jose's claim checks in jose's order: `typ`, required claims, `iss`, `sub`, `aud`, then
 * `nbf`, `exp` and token age against the clock and its tolerance.
 *
 * @param header - The protected header.
 * @param claims - The claim set.
 * @param options - The checks the caller asked for.
 * @param typ - The `typ` the header must carry, if any.
 * @throws What jose throws for the first check that fails.
 */
function validateClaims(
	header: Record<string, unknown>,
	claims: Record<string, unknown>,
	options: jose.JWTVerifyOptions,
	typ: string | undefined,
): void {
	if (
		typ !== undefined &&
		(typeof header.typ !== "string" || normalizeTyp(header.typ) !== normalizeTyp(typ))
	) {
		throw new jose.errors.JWTClaimValidationFailed(
			'unexpected "typ" JWT header value',
			claims,
			"typ",
			CHECK_FAILED,
		);
	}

	let { requiredClaims = [], issuer, subject, audience, maxTokenAge } = options;
	if (issuer !== undefined) present(claims, "iss");
	if (subject !== undefined) present(claims, "sub");
	if (audience !== undefined) present(claims, "aud");
	if (maxTokenAge !== undefined) present(claims, "iat");
	for (let index = requiredClaims.length - 1; index >= 0; index--) {
		present(claims, requiredClaims[index] as string);
	}

	if (
		issuer !== undefined &&
		!(Array.isArray(issuer) ? issuer : [issuer]).includes(claims.iss as string)
	) {
		unexpected(claims, "iss");
	}
	if (subject !== undefined && claims.sub !== subject) unexpected(claims, "sub");
	if (
		audience !== undefined &&
		!audiencePresent(claims.aud, typeof audience === "string" ? [audience] : audience)
	) {
		unexpected(claims, "aud");
	}

	let { clockTolerance } = options;
	let tolerance = 0;
	if (typeof clockTolerance === "string") tolerance = secs(clockTolerance);
	else if (clockTolerance !== undefined) {
		if (typeof clockTolerance !== "number")
			throw new TypeError("Invalid clockTolerance option type");
		tolerance = clockTolerance;
	}
	finite("clockTolerance option", tolerance);

	let { currentDate } = options;
	let now = finite(
		"currentDate option",
		Math.floor((currentDate === undefined ? Date.now() : currentDate.getTime()) / 1000),
	);
	let iat = numericDate(claims, "iat", maxTokenAge !== undefined);
	let nbf = numericDate(claims, "nbf", false);
	if (nbf !== undefined && nbf > now + tolerance) {
		throw new jose.errors.JWTClaimValidationFailed(
			'"nbf" claim timestamp check failed',
			claims,
			"nbf",
			CHECK_FAILED,
		);
	}
	let exp = numericDate(claims, "exp", false);
	if (exp !== undefined && exp <= now - tolerance) {
		throw new jose.errors.JWTExpired(
			'"exp" claim timestamp check failed',
			claims,
			"exp",
			CHECK_FAILED,
		);
	}
	if (maxTokenAge === undefined) return;

	let age = now - (iat as number);
	let max = finite(
		"maxTokenAge option",
		typeof maxTokenAge === "number" ? maxTokenAge : secs(maxTokenAge),
	);
	if (age - tolerance > max) {
		throw new jose.errors.JWTExpired(
			'"iat" claim timestamp check failed (too far in the past)',
			claims,
			"iat",
			CHECK_FAILED,
		);
	}
	if (age < -tolerance) {
		throw new jose.errors.JWTClaimValidationFailed(
			'"iat" claim timestamp check failed (it should be in the past)',
			claims,
			"iat",
			CHECK_FAILED,
		);
	}
}

/**
 * Whether a value serializes the same with and without the `structuredClone` jose takes of a
 * claim set first: strings, finite numbers, booleans, `null` and `undefined`, in arrays and
 * plain objects nested a few levels deep.
 *
 * @param value - A claim value.
 * @param depth - How many more levels to descend.
 */
function plainData(value: unknown, depth: number): boolean {
	switch (typeof value) {
		case "string":
		case "boolean":
		case "undefined":
			return true;
		case "number":
			return Number.isFinite(value);
		case "object": {
			if (value === null) return true;
			if (depth === 0) return false;
			if (Array.isArray(value)) {
				if (Object.getPrototypeOf(value) !== Array.prototype) return false;
				for (let item of value) if (!plainData(item, depth - 1)) return false;
				return true;
			}
			if (!isObject(value)) return false;
			for (let key in value) {
				if (Object.hasOwn(value, key) && !plainData(value[key], depth - 1)) return false;
			}
			return true;
		}
		default:
			return false;
	}
}

/** How deep a claim set may nest and still be serialized directly. */
const MAX_DEPTH = 8;

/**
 * Signs a compact JWT, writing exactly what jose writes, or answers `undefined` when the
 * header, claims or key are outside what this module signs, so the caller signs with jose.
 *
 * @param payload - The claim set.
 * @param header - The protected header, `alg` included.
 * @param key - The private key or secret.
 * @param fallback - Signs with jose, for a key the runtime refuses at signing time.
 * @returns The token, or `undefined` for jose to sign.
 */
export function sign(
	payload: unknown,
	header: Record<string, unknown>,
	key: unknown,
	fallback: () => Promise<string>,
): string | Promise<string> | undefined {
	if (header.crit !== undefined) return undefined;
	let alg = header.alg;
	let algorithm = typeof alg === "string" ? ALGORITHMS.get(alg) : undefined;
	if (!algorithm || !usable(algorithm, key, "sign")) return undefined;
	if (!isObject(payload) || !plainData(payload, MAX_DEPTH)) return undefined;

	let serializedHeader: string;
	try {
		serializedHeader = JSON.stringify(header);
	} catch {
		return undefined;
	}

	let input = `${encodedHeader(serializedHeader)}.${platform.encode(JSON.stringify(payload))}`;
	return finish(algorithm, key, input, fallback);
}

/** How many serialized headers keep their encoding between calls. */
const HEADER_CACHE_SIZE = 64;

/** The base64url encoding of each serialized header recently signed with. */
const HEADERS = new Map<string, string>();

/**
 * A serialized header's base64url encoding, kept for the next token signed with the same one.
 *
 * @param serialized - The header as JSON.
 */
function encodedHeader(serialized: string): string {
	let cached = HEADERS.get(serialized);
	if (cached !== undefined) return cached;
	let encoded = platform.encode(serialized);
	if (HEADERS.size >= HEADER_CACHE_SIZE) HEADERS.delete(HEADERS.keys().next().value as string);
	HEADERS.set(serialized, encoded);
	return encoded;
}

/**
 * Signs the input and joins the signature on; a key the runtime refuses goes to jose, whose
 * own call raises the error a caller sees.
 *
 * @param algorithm - The algorithm.
 * @param key - The usable key.
 * @param input - The signing input.
 * @param fallback - Signs with jose.
 * @returns The token, synchronously where the runtime signs synchronously.
 */
function finish(
	algorithm: SignatureAlgorithm,
	key: SignatureKey,
	input: string,
	fallback: () => Promise<string>,
): string | Promise<string> {
	let made = platform.sign(algorithm, key, input) as ReturnType<SignaturePlatform["sign"]>;
	if (typeof made === "string") return `${input}.${made}`;
	if (made === null) return fallback();
	return made.then((signature) => (signature === null ? fallback() : `${input}.${signature}`));
}

/**
 * Reads a token's header and claims without verifying, or answers `undefined` for any token
 * jose's decoders would refuse, so the caller reproduces their error.
 *
 * @param token - The compact token.
 */
export function decodeCompact(
	token: unknown,
): { header: jose.ProtectedHeaderParameters; payload: jose.JWTPayload } | undefined {
	if (typeof token !== "string") return undefined;
	let first = token.indexOf(".");
	let second = token.indexOf(".", first + 1);
	if (first <= 0 || second < 0 || second === first + 1) return undefined;
	if (token.indexOf(".", second + 1) >= 0) return undefined;
	let payload = parseObject(token.slice(first + 1, second));
	if (!payload) return undefined;
	let header = parseObject(token.slice(0, first));
	if (!header) return undefined;
	return { header: header as jose.ProtectedHeaderParameters, payload };
}
