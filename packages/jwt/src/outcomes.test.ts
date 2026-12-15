/**
 * Pins what `JWT.verify`, `JWT.decode` and signing answer for every token a server meets, the
 * hostile ones included: unsecured and algorithm-confused tokens, unknown keys, every time and
 * claim check, critical headers, malformed and non-canonical encodings, and oversize claims.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { generateKeyPairSync, sign } from "node:crypto";

import * as jose from "jose";
import { beforeAll, describe, expect, test } from "vitest";

import { JWK } from "./jwk.js";
import { JWT } from "./jwt.js";

import type { KeyObject } from "node:crypto";

/** The instant every check runs at, in epoch seconds, so the pinned outcomes never drift. */
const NOW = 1_800_000_000;

/** The date handed to `currentDate`. */
const CURRENT_DATE = new Date(NOW * 1000);

/** The HMAC secret most cases sign with. */
const SECRET = "a-client-secret-that-is-long-enough-for-every-hmac-hash-0123456789";

/** The claims of a token that passes every check at {@link NOW}. */
const CLAIMS = {
	iss: "https://id.example.com",
	sub: "user-123",
	aud: "client-1",
	iat: NOW - 10,
	exp: NOW + 3600,
};

/** Keys every case draws on, generated once. */
interface Keys {
	rsa: JWK.KeyPair;
	rsaPem: string;
	weakRsa: jose.JWK & { kid: string };
	weakRsaPrivate: jose.CryptoKey;
	weakRsaObject: KeyObject;
	ec: JWK.KeyPair;
	ed: JWK.KeyPair;
	other: JWK.KeyPair;
}

let keys: Keys;

beforeAll(async () => {
	let rsaSerialized = await JWK.generateKeyPair(JWK.Algorithm.RS256);
	let weak = generateKeyPairSync("rsa", { modulusLength: 1024 });
	keys = {
		rsa: { ...(await JWK.importKeyPair(rsaSerialized)), id: "rsa-1" },
		rsaPem: rsaSerialized.publicKey,
		weakRsa: { ...(weak.publicKey.export({ format: "jwk" }) as jose.JWK), kid: "weak-1" },
		weakRsaPrivate: (await jose.importJWK(
			weak.privateKey.export({ format: "jwk" }) as jose.JWK,
			"RS256",
		)) as jose.CryptoKey,
		weakRsaObject: weak.privateKey,
		ec: {
			...(await JWK.importKeyPair(await JWK.generateKeyPair(JWK.Algorithm.ES256))),
			id: "ec-1",
		},
		ed: {
			...(await JWK.importKeyPair(await JWK.generateKeyPair(JWK.Algorithm.Ed25519))),
			id: "ed-1",
		},
		other: {
			...(await JWK.importKeyPair(await JWK.generateKeyPair(JWK.Algorithm.ES256))),
			id: "ec-1",
		},
	};
	for (let pair of [keys.rsa, keys.ec, keys.ed, keys.other]) pair.jwk.kid = pair.id;
}, 30_000);

/** @param value - Text or bytes to base64url-encode. */
function b64(value: string | Uint8Array): string {
	return jose.base64url.encode(value);
}

/** @param value - A header or claim set to serialize and encode. */
function segment(value: unknown): string {
	return b64(JSON.stringify(value));
}

/**
 * HMAC-SHA-256 over arbitrary signing input, so a case can sign segments no library would write.
 *
 * @param input - The signing input.
 * @param secret - The key, as text.
 */
async function hmac(input: string, secret = SECRET): Promise<string> {
	let key = await crypto.subtle.importKey(
		"raw",
		new TextEncoder().encode(secret),
		{ name: "HMAC", hash: "SHA-256" },
		false,
		["sign"],
	);
	return b64(
		new Uint8Array(await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(input))),
	);
}

/**
 * A compact token over the given header and payload segments, signed with HMAC.
 *
 * @param header - The encoded header segment.
 * @param payload - The encoded payload segment.
 * @param secret - The key.
 */
async function forge(header: string, payload: string, secret = SECRET): Promise<string> {
	return `${header}.${payload}.${await hmac(`${header}.${payload}`, secret)}`;
}

/**
 * An HS256 token over the given claims and header parameters.
 *
 * @param claims - The claim set.
 * @param header - Extra header parameters.
 */
function hs256(claims: object = CLAIMS, header: object = {}): Promise<string> {
	return forge(segment({ alg: "HS256", typ: "JWT", ...header }), segment(claims));
}

/** What a call answered, reduced to the fields a caller can observe. */
type Outcome =
	| { ok: true; payload: unknown; header: unknown }
	| {
			ok: false;
			name: string;
			code: unknown;
			message: string;
			claim: unknown;
			reason: unknown;
			cause: unknown;
	  };

/**
 * Settles a verification and records its outcome.
 *
 * @param call - The verification.
 */
async function outcome(call: () => Promise<JWT>): Promise<Outcome> {
	try {
		let token = await call();
		return { ok: true, payload: token.payload, header: token.protectedHeader };
	} catch (error) {
		let e = error as Error & Record<string, unknown>;
		return {
			ok: false,
			name: e.name,
			code: e.code,
			message: e.message,
			claim: e.claim,
			reason: e.reason,
			cause: (e.cause as Error | undefined)?.name,
		};
	}
}

/** Options that pin the clock and the HMAC algorithm. */
const HMAC_OPTIONS: JWT.VerifyOptions = { currentDate: CURRENT_DATE, algorithms: ["HS256"] };

/**
 * Verifies an HS256 token with {@link SECRET} at {@link NOW}.
 *
 * @param token - The token.
 * @param options - Options beyond the clock and algorithm.
 */
function verifyHmac(token: string, options: JWT.VerifyOptions = {}): Promise<Outcome> {
	return outcome(() => JWT.verify(token, SECRET, { ...HMAC_OPTIONS, ...options }));
}

describe("HS256", () => {
	test("time and claim checks", async () => {
		let results = {
			valid: await verifyHmac(await hs256()),
			expired: await verifyHmac(await hs256({ ...CLAIMS, exp: NOW - 1 })),
			expiresNow: await verifyHmac(await hs256({ ...CLAIMS, exp: NOW })),
			expiredWithinTolerance: await verifyHmac(await hs256({ ...CLAIMS, exp: NOW - 20 }), {
				clockTolerance: 30,
			}),
			expiredWithinStringTolerance: await verifyHmac(await hs256({ ...CLAIMS, exp: NOW - 20 }), {
				clockTolerance: "30s",
			}),
			expiredBeyondTolerance: await verifyHmac(await hs256({ ...CLAIMS, exp: NOW - 40 }), {
				clockTolerance: 30,
			}),
			expNotNumber: await verifyHmac(await hs256({ ...CLAIMS, exp: "soon" })),
			notYetValid: await verifyHmac(await hs256({ ...CLAIMS, nbf: NOW + 60 })),
			notYetValidWithinTolerance: await verifyHmac(await hs256({ ...CLAIMS, nbf: NOW + 20 }), {
				clockTolerance: 30,
			}),
			nbfNow: await verifyHmac(await hs256({ ...CLAIMS, nbf: NOW })),
			iatInFutureWithMaxAge: await verifyHmac(await hs256({ ...CLAIMS, iat: NOW + 60 }), {
				maxTokenAge: "1h",
			}),
			iatTooOld: await verifyHmac(await hs256({ ...CLAIMS, iat: NOW - 7200 }), {
				maxTokenAge: 3600,
			}),
			iatMissingWithMaxAge: await verifyHmac(await hs256({ ...CLAIMS, iat: undefined }), {
				maxTokenAge: 3600,
			}),
			iatNotNumber: await verifyHmac(await hs256({ ...CLAIMS, iat: "x" })),
			issuerMatches: await verifyHmac(await hs256(), { issuer: "https://id.example.com" }),
			issuerMismatch: await verifyHmac(await hs256(), { issuer: "https://other.example.com" }),
			issuerList: await verifyHmac(await hs256(), {
				issuer: ["https://a.example.com", "https://id.example.com"],
			}),
			issuerMissing: await verifyHmac(await hs256({ ...CLAIMS, iss: undefined }), {
				issuer: "https://id.example.com",
			}),
			audienceMismatch: await verifyHmac(await hs256(), { audience: "client-2" }),
			audienceArrayClaim: await verifyHmac(await hs256({ ...CLAIMS, aud: ["x", "client-1"] }), {
				audience: "client-1",
			}),
			audienceList: await verifyHmac(await hs256(), { audience: ["client-2", "client-1"] }),
			subjectMismatch: await verifyHmac(await hs256(), { subject: "user-456" }),
			requiredMissing: await verifyHmac(await hs256(), { requiredClaims: ["jti", "nonce"] }),
			typRequired: await verifyHmac(await hs256(), { typ: "at+jwt" }),
			typNormalized: await verifyHmac(await hs256(CLAIMS, { typ: "application/AT+JWT" }), {
				typ: "at+jwt",
			}),
			maxAuthAgeMissing: await verifyHmac(await hs256(), { maxAuthAge: 300 }),
			maxAuthAgeOld: await verifyHmac(await hs256({ ...CLAIMS, auth_time: NOW - 600 }), {
				maxAuthAge: "5m",
			}),
			invalidClockTolerance: await verifyHmac(await hs256(), {
				clockTolerance: true as unknown as number,
			}),
			invalidCurrentDate: await verifyHmac(await hs256(), { currentDate: new Date(Number.NaN) }),
		};
		expect(results).toMatchSnapshot();
	});

	test("algorithm and key refusals", async () => {
		let unsecured = `${segment({ alg: "none" })}.${segment(CLAIMS)}.`;
		let results = {
			noneByDefault: await outcome(() =>
				JWT.verify(unsecured, SECRET, { currentDate: CURRENT_DATE }),
			),
			noneListed: await verifyHmac(unsecured, { algorithms: ["none", "HS256"] }),
			hmacNotListed: await outcome(async () =>
				JWT.verify(await hs256(), SECRET, { currentDate: CURRENT_DATE }),
			),
			otherHmacPinned: await verifyHmac(await hs256(), { algorithms: ["HS512"] }),
			wrongSecret: await outcome(async () => JWT.verify(await hs256(), `${SECRET}x`, HMAC_OPTIONS)),
			bytesSecret: await outcome(async () =>
				JWT.verify(await hs256(), new TextEncoder().encode(SECRET), HMAC_OPTIONS),
			),
			emptySecret: await outcome(async () =>
				JWT.verify(await forge(segment({ alg: "HS256" }), segment(CLAIMS), ""), "", HMAC_OPTIONS),
			),
			algNotString: await verifyHmac(await forge(segment({ alg: 256 }), segment(CLAIMS))),
			algMissing: await verifyHmac(await forge(segment({ typ: "JWT" }), segment(CLAIMS))),
			algUnsupported: await verifyHmac(await hs256(CLAIMS, { alg: "HS999" }), {
				algorithms: ["HS999"],
			}),
			algorithmsNotStrings: await verifyHmac(await hs256(), {
				algorithms: [1 as unknown as string],
			}),
		};
		expect(results).toMatchSnapshot();
	});

	test("critical and unencoded-payload headers", async () => {
		let results = {
			critUnknown: await verifyHmac(await hs256(CLAIMS, { crit: ["exp"], exp: 1 })),
			critEmpty: await verifyHmac(await hs256(CLAIMS, { crit: [] })),
			critNotArray: await verifyHmac(await hs256(CLAIMS, { crit: "b64" })),
			critB64False: await verifyHmac(await hs256(CLAIMS, { crit: ["b64"], b64: false })),
			critB64True: await verifyHmac(await hs256(CLAIMS, { crit: ["b64"], b64: true })),
			critB64Missing: await verifyHmac(await hs256(CLAIMS, { crit: ["b64"] })),
			critRecognizedByOption: await verifyHmac(await hs256(CLAIMS, { crit: ["ext"], ext: 1 }), {
				crit: { ext: true },
			}),
			b64WithoutCrit: await verifyHmac(await hs256(CLAIMS, { b64: false })),
		};
		expect(results).toMatchSnapshot();
	});

	test("malformed and non-canonical encodings", async () => {
		let good = await hs256();
		let [header = "", payload = "", signature = ""] = good.split(".");
		let results = {
			twoSegments: await verifyHmac(`${header}.${payload}`),
			fourSegments: await verifyHmac(`${good}.x`),
			empty: await verifyHmac(""),
			headerNotBase64: await verifyHmac(`${header}*.${payload}.${signature}`),
			headerNotJson: await verifyHmac(await forge(b64("{alg"), payload)),
			headerArray: await verifyHmac(await forge(segment(["HS256"]), payload)),
			headerNotUtf8: await verifyHmac(await forge(b64(new Uint8Array([0xff, 0xfe])), payload)),
			payloadNotBase64Unsigned: await verifyHmac(`${header}.${payload}*.${signature}`),
			payloadNotBase64Signed: await verifyHmac(await forge(header, `${payload}*`)),
			payloadNonAscii: await verifyHmac(`${header}.${payload}é.${signature}`),
			payloadNotJson: await verifyHmac(await forge(header, b64("{sub"))),
			payloadArray: await verifyHmac(await forge(header, segment([CLAIMS]))),
			payloadNotUtf8: await verifyHmac(
				await forge(header, b64(new Uint8Array([0x7b, 0xff, 0x7d]))),
			),
			payloadEmpty: await verifyHmac(await forge(header, "")),
			signatureNotBase64: await verifyHmac(`${header}.${payload}.${signature}*`),
			signatureEmpty: await verifyHmac(`${header}.${payload}.`),
			signaturePadded: await verifyHmac(`${good}=`),
			signatureWithStandardAlphabet: await verifyHmac(
				`${header}.${payload}.${signature.replaceAll("-", "+").replaceAll("_", "/")}`,
			),
			signatureWithSpace: await verifyHmac(
				`${header}.${payload}.${signature.slice(0, 4)} ${signature.slice(4)}`,
			),
			signatureTruncated: await verifyHmac(`${header}.${payload}.${signature.slice(0, -2)}`),
			signatureNonCanonicalTail: await verifyHmac(
				`${header}.${payload}.${signature.slice(0, -1)}${String.fromCharCode(signature.charCodeAt(signature.length - 1) ^ 1)}`,
			),
			signatureNonCanonicalBits: await verifyHmac(
				`${header}.${payload}.${nonCanonical(signature)}`,
			),
			headerPadded: await verifyHmac(await forge(`${segment({ alg: "HS256", t: 1 })}=`, payload)),
			payloadWithSpaceSigned: await verifyHmac(
				await forge(header, `${payload.slice(0, 8)} ${payload.slice(8)}`),
			),
			duplicateClaim: await verifyHmac(
				await forge(header, b64('{"sub":"a","sub":"b","exp":1800003600}')),
			),
			protoClaim: await verifyHmac(
				await forge(header, b64('{"__proto__":{"admin":true},"exp":1800003600}')),
			),
		};
		expect(results).toMatchSnapshot();
	});

	test("oversize claims", async () => {
		let big = { ...CLAIMS, blob: "x".repeat(1_000_000) };
		let result = await verifyHmac(await hs256(big));
		expect(result.ok).toBe(true);
		expect(result.ok && (result.payload as { blob: string }).blob.length).toBe(1_000_000);
	});
});

describe("asymmetric", () => {
	test("algorithm confusion, unknown keys and weak keys", async () => {
		let rsaHs = await forge(segment({ alg: "HS256", kid: "rsa-1" }), segment(CLAIMS), keys.rsaPem);
		let rsaToken = await new JWT(CLAIMS).sign(JWK.Algorithm.RS256, [keys.rsa]);
		let [rsaHeader = "", rsaPayload = "", rsaSignature = ""] = rsaToken.split(".");
		let weakInput = `${segment({ alg: "RS256", kid: "weak-1" })}.${segment(CLAIMS)}`;
		let weak = `${weakInput}.${b64(sign("sha256", new TextEncoder().encode(weakInput), keys.weakRsaObject))}`;
		let options = { currentDate: CURRENT_DATE };
		let results = {
			rsaValid: await outcome(() => JWT.verify(rsaToken, [keys.rsa], options)),
			rsaThroughResolver: await outcome(async () =>
				JWT.verify(rsaToken, await JWK.importLocal({ keys: [keys.rsa.jwk] }), options),
			),
			hsWithPublicKeyAgainstPair: await outcome(() => JWT.verify(rsaHs, [keys.rsa], options)),
			hsWithPublicKeyBothListed: await outcome(() =>
				JWT.verify(rsaHs, [keys.rsa], { ...options, algorithms: ["HS256", "RS256"] }),
			),
			hsWithPublicKeyAsSecret: await outcome(() =>
				JWT.verify(rsaHs, keys.rsaPem, { ...options, algorithms: ["HS256"] }),
			),
			rsHeaderOnEcKey: await outcome(() =>
				JWT.verify(
					`${segment({ alg: "RS256", kid: "ec-1" })}.${rsaPayload}.${rsaSignature}`,
					[keys.ec],
					options,
				),
			),
			unknownKid: await outcome(() =>
				JWT.verify(
					`${segment({ alg: "RS256", typ: "JWT", kid: "rsa-2" })}.${rsaPayload}.${rsaSignature}`,
					[keys.rsa],
					options,
				),
			),
			noKid: await outcome(() =>
				JWT.verify(
					`${segment({ alg: "RS256", typ: "JWT" })}.${rsaPayload}.${rsaSignature}`,
					[keys.rsa],
					options,
				),
			),
			twoMatchingKeys: await outcome(async () =>
				JWT.verify(
					await new JWT(CLAIMS).sign(JWK.Algorithm.ES256, [keys.ec]),
					[keys.ec, keys.other],
					options,
				),
			),
			wrongKeySameKid: await outcome(async () =>
				JWT.verify(
					await new JWT(CLAIMS).sign(JWK.Algorithm.ES256, [keys.other]),
					[keys.ec],
					options,
				),
			),
			editedPayload: await outcome(() =>
				JWT.verify(
					`${rsaHeader}.${segment({ ...CLAIMS, sub: "admin" })}.${rsaSignature}`,
					[keys.rsa],
					options,
				),
			),
			weakRsaKey: await outcome(() => JWT.verify(weak, [{ jwk: keys.weakRsa }], options)),
			emptyKeySet: await outcome(() => JWT.verify(rsaToken, [], options)),
		};
		expect(results).toMatchSnapshot();
	});

	test("ECDSA and Ed25519 signature shapes", async () => {
		let ecToken = await new JWT(CLAIMS).sign(JWK.Algorithm.ES256, [keys.ec]);
		let [ecHeader = "", ecPayload = "", ecSignature = ""] = ecToken.split(".");
		let raw = jose.base64url.decode(ecSignature);
		let der = derSignature(raw);
		let edToken = await new JWT(CLAIMS).sign(JWK.Algorithm.Ed25519, [keys.ed]);
		let [, edPayload = "", edSignature = ""] = edToken.split(".");
		let options = { currentDate: CURRENT_DATE };
		let results = {
			ecValid: await outcome(() => JWT.verify(ecToken, [keys.ec], options)),
			ecDerSignature: await outcome(() =>
				JWT.verify(`${ecHeader}.${ecPayload}.${b64(der)}`, [keys.ec], options),
			),
			ecShortSignature: await outcome(() =>
				JWT.verify(`${ecHeader}.${ecPayload}.${b64(raw.subarray(0, 63))}`, [keys.ec], options),
			),
			ecZeroSignature: await outcome(() =>
				JWT.verify(`${ecHeader}.${ecPayload}.${b64(new Uint8Array(64))}`, [keys.ec], options),
			),
			edValid: await outcome(() => JWT.verify(edToken, [keys.ed], options)),
			edUnderLegacyName: await outcome(() =>
				JWT.verify(
					`${segment({ alg: "EdDSA", typ: "JWT", kid: "ed-1" })}.${edPayload}.${edSignature}`,
					[keys.ed],
					options,
				),
			),
			edLegacyNotPinned: await outcome(() =>
				JWT.verify(
					`${segment({ alg: "EdDSA", typ: "JWT", kid: "ed-1" })}.${edPayload}.${edSignature}`,
					[keys.ed],
					{ ...options, algorithms: ["ES256"] },
				),
			),
			edFlippedSignature: await outcome(() =>
				JWT.verify(
					edToken.slice(0, -2) + (edToken.endsWith("AA") ? "BA" : "AA"),
					[keys.ed],
					options,
				),
			),
		};
		expect(results).toMatchSnapshot();
	});
});

/** The base64url alphabet, in value order. */
const ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_";

/**
 * Sets the unused low bits of a 32-byte value's last base64url character, which a strict
 * decoder refuses and a lenient one reads as the same bytes.
 *
 * @param encoded - The canonical 43-character encoding.
 */
function nonCanonical(encoded: string): string {
	let last = ALPHABET.indexOf(encoded.at(-1) ?? "A");
	return `${encoded.slice(0, -1)}${ALPHABET[last | 0b11]}`;
}

/**
 * Re-encodes a raw `r || s` ECDSA signature as DER, the shape jsonwebtoken-era code writes by
 * mistake.
 *
 * @param raw - The 64-byte P-256 signature.
 */
function derSignature(raw: Uint8Array): Uint8Array {
	let integer = (bytes: Uint8Array): number[] => {
		let start = 0;
		while (start < bytes.length - 1 && bytes[start] === 0) start++;
		let body = [...bytes.subarray(start)];
		if ((body[0] ?? 0) & 0x80) body.unshift(0);
		return [0x02, body.length, ...body];
	};
	let body = [...integer(raw.subarray(0, 32)), ...integer(raw.subarray(32))];
	return new Uint8Array([0x30, body.length, ...body]);
}

describe("decode", () => {
	/**
	 * @param token - What to decode.
	 * @returns The header and claims, or the error's name, message and cause.
	 */
	function decoded(token: unknown): unknown {
		try {
			let jwt = JWT.decode(token as string);
			return { header: jwt.protectedHeader, payload: jwt.payload };
		} catch (error) {
			let e = error as Error;
			return { name: e.name, message: e.message, cause: (e.cause as Error | undefined)?.name };
		}
	}

	test("answers what it answered before", async () => {
		let good = await hs256();
		let [header = "", payload = "", signature = ""] = good.split(".");
		expect({
			valid: decoded(good),
			unsigned: decoded(`${header}.${payload}.`),
			fiveSegments: decoded(`${good}.a.b`),
			twoSegments: decoded(`${header}.${payload}`),
			emptyPayload: decoded(`${header}..${signature}`),
			emptyHeader: decoded(`.${payload}.${signature}`),
			headerNotJson: decoded(`${b64("{")}.${payload}.`),
			payloadNotBase64: decoded(`${header}.${payload}*.`),
			payloadNotJson: decoded(`${header}.${b64("{")}.`),
			payloadArray: decoded(`${header}.${segment([1])}.`),
			payloadNotUtf8: decoded(`${header}.${b64(new Uint8Array([0x7b, 0xff, 0x7d]))}.`),
			headerArray: decoded(`${segment([1])}.${payload}.`),
			notString: decoded(42),
			whitespace: decoded(`${header}.${payload.slice(0, 8)} ${payload.slice(8)}.`),
		}).toMatchSnapshot();
	});
});

describe("signing", () => {
	test("deterministic algorithms write what jose writes", async () => {
		let payload = { ...CLAIMS, name: "Zoë 🍕", nested: { a: [1, 2, { b: null }] }, n: 1.5 };
		let ours = {
			hs256: await new JWT(payload).signWith(SECRET, { alg: "HS256" }),
			hs512: await new JWT(payload).signWith(new TextEncoder().encode(SECRET), { alg: "HS512" }),
			rs256: await new JWT(payload).sign(JWK.Algorithm.RS256, [keys.rsa]),
			ed25519: await new JWT(payload).sign(JWK.Algorithm.Ed25519, [keys.ed]),
			withHeader: await new JWT(payload).signWith(SECRET, {
				alg: "HS256",
				header: { typ: null, kid: "k", cty: "x", extra: { y: [1] } },
			}),
		};
		let secret = new TextEncoder().encode(SECRET);
		let theirs = {
			hs256: await new jose.SignJWT(payload)
				.setProtectedHeader({ alg: "HS256", typ: "JWT" })
				.sign(secret),
			hs512: await new jose.SignJWT(payload)
				.setProtectedHeader({ alg: "HS512", typ: "JWT" })
				.sign(secret),
			rs256: await new jose.SignJWT(payload)
				.setProtectedHeader({ alg: "RS256", typ: "JWT", kid: "rsa-1" })
				.sign(keys.rsa.private),
			ed25519: await new jose.SignJWT(payload)
				.setProtectedHeader({ alg: "Ed25519", typ: "JWT", kid: "ed-1" })
				.sign(keys.ed.private),
			withHeader: await new jose.SignJWT(payload)
				.setProtectedHeader({ cty: "x", extra: { y: [1] }, alg: "HS256", kid: "k" })
				.sign(secret),
		};
		expect(ours).toEqual(theirs);
	});

	test("refusals", async () => {
		/** @param call - A signing call expected to fail. */
		async function refusal(call: () => Promise<string>): Promise<unknown> {
			try {
				return { ok: await call() };
			} catch (error) {
				let e = error as Error;
				return { name: e.name, message: e.message };
			}
		}
		let results = {
			infiniteExp: await refusal(() =>
				new JWT({ exp: Number.POSITIVE_INFINITY }).signWith(SECRET, { alg: "HS256" }),
			),
			functionClaim: await refusal(() =>
				new JWT({ f: () => 1 }).signWith(SECRET, { alg: "HS256" }),
			),
			bigintClaim: await refusal(() => new JWT({ n: 1n }).signWith(SECRET, { alg: "HS256" })),
			emptySecret: await refusal(() => new JWT(CLAIMS).signWith("", { alg: "HS256" })),
			critHeader: await refusal(() =>
				new JWT(CLAIMS).signWith(SECRET, { alg: "HS256", header: { crit: ["x"], x: 1 } }),
			),
			b64False: await refusal(() =>
				new JWT(CLAIMS).signWith(SECRET, { alg: "HS256", header: { crit: ["b64"], b64: false } }),
			),
			weakRsa: await refusal(() => new JWT(CLAIMS).signWith(keys.weakRsaPrivate, { alg: "RS256" })),
			publicKeyCannotSign: await refusal(() =>
				new JWT(CLAIMS).signWith(keys.ec.public, { alg: "ES256" }),
			),
			keyForOtherAlgorithm: await refusal(() =>
				new JWT(CLAIMS).signWith(keys.ec.private, { alg: "ES384" }),
			),
		};
		expect(results).toMatchSnapshot();
		expect(() => JWT.sign(new JWT({ f: () => 1 }), JWK.Algorithm.ES256, [keys.ec])).toThrow(
			"could not be cloned",
		);
	});
});
