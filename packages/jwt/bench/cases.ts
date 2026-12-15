import { createPrivateKey, createPublicKey } from "node:crypto";

/**
 * Every case the JWT benchmarks time against jose, jsonwebtoken and fast-jwt: verifying access
 * and ID tokens, signing them, decoding without verifying, and rejecting bad tokens, with keys
 * generated in each process. `bun run bench --only jwt` reads this list.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { BenchCase, Suite } from "@sdxc/bench";

import { defineCase } from "@sdxc/bench";
import { createDecoder, createSigner, createVerifier } from "fast-jwt";
import * as jose from "jose";
import jsonwebtoken from "jsonwebtoken";

import { JWK } from "../src/jwk.js";
import { JWT } from "../src/jwt.js";

import type { KeyObject } from "node:crypto";

/** Asymmetric operations per timed call: each verifies or signs in tens of microseconds. */
const TIMES = 100;

/** HMAC operations per timed call: each takes a microsecond or a few. */
const HMAC_TIMES = 1000;

/** RSA signatures per timed call: each takes about a third of a millisecond. */
const RSA_SIGN_TIMES = 10;

/** Decodes per timed call: each takes under a microsecond. */
const DECODE_TIMES = 10_000;

/** The issuer every token names and every verifier expects. */
const ISSUER = "https://id.example.com";

/** The audience every token names and every verifier expects. */
const AUDIENCE = "client-4f1c";

/** The HMAC secret access tokens are signed with: 32 random-looking bytes as text. */
const SECRET = "c3f1a8e2b7d94c5f6a0e1d2b3c4f5a6e";

/** Seconds since the epoch, for building claims that hold for the length of a run. */
function now(): number {
	return Math.floor(Date.now() / 1000);
}

/** The claims of an access token or ID token, issued now and valid for an hour. */
function claims(): Record<string, unknown> {
	let issued = now();
	return {
		iss: ISSUER,
		sub: "user-8c2d4e6f",
		aud: AUDIENCE,
		iat: issued,
		exp: issued + 3600,
		scope: "openid profile email",
		email: "alice@example.com",
	};
}

/**
 * Runs `call` in sequence, as a server does across requests, and answers the last output.
 *
 * @param call - One operation.
 * @param times - How many times.
 */
function repeat<Input, Output>(
	call: (input: Input) => Output | Promise<Output>,
	times: number = TIMES,
): (input: Input) => Promise<Output> {
	return async (input) => {
		let last = await call(input);
		for (let index = 1; index < times; index++) last = await call(input);
		return last;
	};
}

/**
 * Runs a synchronous `call` {@link DECODE_TIMES} times and answers the last output.
 *
 * @param call - One operation.
 */
function repeatSync<Input, Output>(call: (input: Input) => Output): (input: Input) => Output {
	return (input) => {
		let last = call(input);
		for (let index = 1; index < DECODE_TIMES; index++) last = call(input);
		return last;
	};
}

/**
 * Answers `"rejected"` when the call throws or rejects, so every library's refusal reads the
 * same and a library that accepts the token shows a differing output.
 *
 * @param call - One verification expected to fail.
 */
function rejection<Input>(call: (input: Input) => unknown): (input: Input) => Promise<string> {
	return async (input) => {
		try {
			await call(input);
			return "accepted";
		} catch {
			return "rejected";
		}
	};
}

/** The asymmetric algorithms the cases sign and verify with. */
type Asymmetric = "RS256" | "ES256" | "EdDSA";

/** A key pair in every form the libraries read. */
interface KeyPair {
	alg: Asymmetric;
	kid: string;
	/** For jose and this package. */
	privateKey: jose.CryptoKey;
	publicKey: jose.CryptoKey;
	/** The public JWK, as a JWKS publishes it. */
	jwk: jose.JWK;
	/** For jsonwebtoken. */
	privateObject: KeyObject;
	publicObject: KeyObject;
	/** For fast-jwt. */
	privatePem: string;
	publicPem: string;
	/** This package's own pair. */
	sdxc: JWK.KeyPair;
}

/**
 * Generates a key pair for `alg` with jose and exports it to every form a library reads.
 *
 * @param alg - The algorithm.
 */
async function keyPair(alg: Asymmetric): Promise<KeyPair> {
	let { privateKey, publicKey } = await jose.generateKeyPair(alg, { extractable: true });
	let kid = `key-${alg.toLowerCase()}`;
	let jwk = { ...(await jose.exportJWK(publicKey)), kid, alg, use: "sig" };
	let privatePem = await jose.exportPKCS8(privateKey);
	let publicPem = await jose.exportSPKI(publicKey);
	let sdxc = await JWK.importKeyPair({
		id: "00000000-0000-4000-8000-000000000000",
		alg: alg === "EdDSA" ? "Ed25519" : alg,
		publicKey: publicPem,
		privateKey: privatePem,
		created: Date.now(),
	});
	return {
		alg,
		kid,
		privateKey,
		publicKey,
		jwk,
		privateObject: createPrivateKey(privatePem),
		publicObject: createPublicKey(publicPem),
		privatePem,
		publicPem,
		sdxc: { ...sdxc, id: kid },
	};
}

/**
 * Signs the claims with jose, the library most tokens in the wild come from.
 *
 * @param payload - The claims.
 * @param alg - The algorithm.
 * @param key - The private key or secret.
 * @param kid - The key id, when there is one.
 */
function joseSign(
	payload: Record<string, unknown>,
	alg: string,
	key: jose.CryptoKey | Uint8Array,
	kid?: string,
): Promise<string> {
	return new jose.SignJWT(payload).setProtectedHeader({ alg, typ: "JWT", kid }).sign(key);
}

/** The verifier options every library is given: the issuer and audience OIDC requires. */
const JOSE_OPTIONS = { issuer: ISSUER, audience: AUDIENCE } as const;

/** A token to verify and the key that verifies it, in every library's form. */
interface VerifyInput {
	token: string;
	keys: KeyPair;
	/** The JWKS resolver this package and jose verify through, built once. */
	sdxcKeys: JWK.KeyResolver;
	joseKeys: jose.JWTVerifyGetKey;
}

/**
 * A token signed with a fresh `alg` key pair, ready to verify against a JWKS.
 *
 * @param alg - The algorithm.
 * @param payload - The claims; an ID token's by default.
 */
async function verifyInput(alg: Asymmetric, payload = claims()): Promise<VerifyInput> {
	let keys = await keyPair(alg);
	let token = await joseSign(payload, alg, keys.privateKey, keys.kid);
	let jwks = { keys: [keys.jwk] };
	return {
		token,
		keys,
		sdxcKeys: await JWK.importLocal(jwks),
		joseKeys: jose.createLocalJWKSet(jwks),
	};
}

/** The algorithms this package verifies an asymmetric token under, as a caller pins them. */
const PINNED: Record<Asymmetric, JWK.Algorithm[]> = {
	RS256: [JWK.Algorithm.RS256],
	ES256: [JWK.Algorithm.ES256],
	EdDSA: [JWK.Algorithm.Ed25519],
};

/**
 * Verifying an ID token signed under `alg` against a JWKS with each library that supports it.
 *
 * @param alg - The algorithm.
 * @param name - The row's name.
 */
function verifyJwksCase(alg: Asymmetric, name: string): BenchCase {
	let fast: ReturnType<typeof createVerifier> | undefined;
	let libraries: Parameters<typeof defineCase<VerifyInput>>[0]["libraries"] = [
		{
			name: "@sdxc/jwt",
			run: repeat((input) =>
				JWT.verify(input.token, input.sdxcKeys, { ...JOSE_OPTIONS, algorithms: PINNED[alg] }),
			),
		},
		{
			name: "jose",
			package: "jose",
			run: repeat(
				async (input) =>
					(
						await jose.jwtVerify(input.token, input.joseKeys, {
							...JOSE_OPTIONS,
							algorithms: [alg],
						})
					).payload,
			),
		},
	];
	if (alg !== "EdDSA") {
		libraries.push({
			name: "jsonwebtoken",
			package: "jsonwebtoken",
			run: repeat((input) =>
				jsonwebtoken.verify(input.token, input.keys.publicObject, {
					algorithms: [alg],
					issuer: ISSUER,
					audience: AUDIENCE,
				}),
			),
		});
	}
	libraries.push({
		name: "fast-jwt",
		package: "fast-jwt",
		run: repeat((input) => {
			fast ??= createVerifier({
				key: input.keys.publicPem,
				algorithms: [alg],
				allowedIss: ISSUER,
				allowedAud: AUDIENCE,
			});
			return fast(input.token);
		}),
	});
	return defineCase({ name, input: () => verifyInput(alg), libraries });
}

/** An HS256 access token and the secret in each library's form. */
interface HmacInput {
	token: string;
	secret: Uint8Array;
}

/** Builds an HS256 access token signed by jose. */
async function hmacInput(payload = claims()): Promise<HmacInput> {
	let secret = new TextEncoder().encode(SECRET);
	return { token: await joseSign(payload, "HS256", secret), secret };
}

/**
 * The libraries verifying an HS256 token, as an API server does on every request.
 *
 * @returns One definition per library, the fast-jwt verifier built on first call.
 */
function hmacVerifiers(): Parameters<typeof defineCase<HmacInput>>[0]["libraries"] {
	let fast: ReturnType<typeof createVerifier> | undefined;
	return [
		{
			name: "@sdxc/jwt",
			run: (input) => JWT.verify(input.token, SECRET, { ...JOSE_OPTIONS, algorithms: ["HS256"] }),
		},
		{
			name: "jose",
			package: "jose",
			run: async (input) =>
				(
					await jose.jwtVerify(input.token, input.secret, {
						...JOSE_OPTIONS,
						algorithms: ["HS256"],
					})
				).payload,
		},
		{
			name: "jsonwebtoken",
			package: "jsonwebtoken",
			run: (input) =>
				jsonwebtoken.verify(input.token, SECRET, {
					algorithms: ["HS256"],
					issuer: ISSUER,
					audience: AUDIENCE,
				}),
		},
		{
			name: "fast-jwt",
			package: "fast-jwt",
			run: (input) => {
				fast ??= createVerifier({
					key: SECRET,
					algorithms: ["HS256"],
					allowedIss: ISSUER,
					allowedAud: AUDIENCE,
				});
				return fast(input.token);
			},
		},
	];
}

/** Verifying an HS256 access token with a shared secret, the check behind every API request. */
const VERIFY_HS256_CASE: BenchCase = defineCase({
	name: `verify an HS256 access token ×${HMAC_TIMES}`,
	input: () => hmacInput(),
	libraries: hmacVerifiers().map((library) => ({
		...library,
		run: repeat(library.run!, HMAC_TIMES),
	})),
});

/** Rejecting an HS256 token that expired a minute ago. */
const REJECT_EXPIRED_CASE: BenchCase = defineCase({
	name: `reject an expired HS256 token ×${HMAC_TIMES}`,
	input: () => hmacInput({ ...claims(), iat: now() - 3660, exp: now() - 60 }),
	libraries: hmacVerifiers().map((library) => ({
		...library,
		run: repeat(rejection(library.run!), HMAC_TIMES),
	})),
});

/** Rejecting an HS256 token whose signature was made with another secret. */
const REJECT_SIGNATURE_CASE: BenchCase = defineCase({
	name: `reject an HS256 token with a bad signature ×${HMAC_TIMES}`,
	input: async () => {
		let other = new TextEncoder().encode(`${SECRET}-rotated`);
		return {
			token: await joseSign(claims(), "HS256", other),
			secret: new TextEncoder().encode(SECRET),
		};
	},
	libraries: hmacVerifiers().map((library) => ({
		...library,
		run: repeat(rejection(library.run!), HMAC_TIMES),
	})),
});

/** Rejecting a token whose payload segment is not base64url. */
const REJECT_MALFORMED_CASE: BenchCase = defineCase({
	name: `reject a malformed token ×${HMAC_TIMES}`,
	input: async () => {
		let { token, secret } = await hmacInput();
		let [header, , signature] = token.split(".");
		return { token: `${header}.eyJzdWIiOiJ1c2VyIi*.${signature}`, secret };
	},
	libraries: hmacVerifiers().map((library) => ({
		...library,
		run: repeat(rejection(library.run!), HMAC_TIMES),
	})),
});

/** Verifying an RS256 ID token, the algorithm most identity providers sign with. */
const VERIFY_RS256_CASE = verifyJwksCase("RS256", `verify an RS256 ID token with a JWKS ×${TIMES}`);

/** Verifying an ES256 ID token against a JWKS. */
const VERIFY_ES256_CASE = verifyJwksCase("ES256", `verify an ES256 ID token with a JWKS ×${TIMES}`);

/** Verifying an Ed25519 token, named `EdDSA` as most issuers still write it. */
const VERIFY_EDDSA_CASE = verifyJwksCase("EdDSA", `verify an EdDSA ID token with a JWKS ×${TIMES}`);

/**
 * Checks that a token one library signed verifies with jose, the reference verifier, and with
 * this package, so a signing row times interoperable work.
 *
 * @param token - The token.
 * @param alg - Its algorithm.
 * @param input - The keys that verify it.
 * @param library - Who signed it, for the error.
 */
async function crossCheck(
	token: string,
	alg: string,
	input: SignInput,
	library: string,
): Promise<void> {
	let key = input.keys?.publicKey ?? input.secret;
	let byJose = await jose.jwtVerify(token, key, { ...JOSE_OPTIONS, algorithms: [alg] });
	let jwks: JWT.VerificationInput = input.keys ? [{ jwk: input.keys.jwk }] : input.secret;
	let pinned = alg === "EdDSA" ? ["Ed25519"] : [alg];
	let byUs = await JWT.verify(token, jwks, { ...JOSE_OPTIONS, algorithms: pinned });
	if (byUs.subject !== byJose.payload.sub) throw new Error(`${library}'s ${alg} token differs`);
}

/**
 * Claims and keys a signing row signs with. The claims leave out `iat`, which jsonwebtoken
 * and fast-jwt drop when told not to stamp the current time, so every library signs one set.
 */
interface SignInput {
	payload: Record<string, unknown>;
	secret: Uint8Array;
	keys: KeyPair | undefined;
}

/**
 * Signing an access token under `alg` with each library, after checking that each library's
 * token verifies with jose and with this package.
 *
 * @param alg - The algorithm.
 * @param name - The row's name.
 */
function signCase(alg: "HS256" | "RS256" | "ES256", name: string, times: number): BenchCase {
	let fastSigner: ((payload: Record<string, unknown>) => string) | undefined;
	let fast = (input: SignInput): string => {
		fastSigner ??= createSigner({
			key: alg === "HS256" ? SECRET : input.keys!.privatePem,
			algorithm: alg,
			noTimestamp: true,
			kid: alg === "HS256" ? undefined : input.keys!.kid,
		}) as (payload: Record<string, unknown>) => string;
		return fastSigner(input.payload);
	};
	let sdxc = (input: SignInput): Promise<string> =>
		alg === "HS256"
			? new JWT(input.payload).signWith(SECRET, { alg })
			: new JWT(input.payload).sign(alg, [input.keys!.sdxc]);
	let viaJose = (input: SignInput): Promise<string> =>
		alg === "HS256"
			? joseSign(input.payload, alg, input.secret)
			: joseSign(input.payload, alg, input.keys!.privateKey, input.keys!.kid);
	let viaJsonwebtoken = (input: SignInput): string =>
		jsonwebtoken.sign(input.payload, alg === "HS256" ? SECRET : input.keys!.privateObject, {
			algorithm: alg,
			noTimestamp: true,
			...(alg === "HS256" ? {} : { keyid: input.keys!.kid }),
		});

	return defineCase({
		name,
		input: async () => {
			let { iat: _iat, ...payload } = claims();
			let input: SignInput = {
				payload,
				secret: new TextEncoder().encode(SECRET),
				keys: alg === "HS256" ? undefined : await keyPair(alg),
			};
			await crossCheck(await sdxc(input), alg, input, "@sdxc/jwt");
			await crossCheck(await viaJose(input), alg, input, "jose");
			await crossCheck(viaJsonwebtoken(input), alg, input, "jsonwebtoken");
			await crossCheck(fast(input), alg, input, "fast-jwt");
			return input;
		},
		libraries: [
			{ name: "@sdxc/jwt", run: repeat(sdxc, times) },
			{ name: "jose", package: "jose", run: repeat(viaJose, times) },
			{ name: "jsonwebtoken", package: "jsonwebtoken", run: repeat(viaJsonwebtoken, times) },
			{ name: "fast-jwt", package: "fast-jwt", run: repeat(fast, times) },
		],
	});
}

/** Signing an HS256 access token with a shared secret. */
const SIGN_HS256_CASE = signCase("HS256", `sign an HS256 access token ×${HMAC_TIMES}`, HMAC_TIMES);

/** Signing an RS256 ID token with a private key. */
const SIGN_RS256_CASE = signCase(
	"RS256",
	`sign an RS256 ID token ×${RSA_SIGN_TIMES}`,
	RSA_SIGN_TIMES,
);

/** Signing an ES256 access token with a private key. */
const SIGN_ES256_CASE = signCase("ES256", `sign an ES256 access token ×${TIMES}`, TIMES);

/** Reading a token's header and claims without verifying, to pick its issuer's keys. */
const DECODE_CASE: BenchCase = defineCase({
	name: `decode a token without verifying ×${DECODE_TIMES}`,
	input: async () => (await verifyInput("ES256")).token,
	libraries: (() => {
		let fast: ReturnType<typeof createDecoder> | undefined;
		return [
			{
				name: "@sdxc/jwt",
				run: repeatSync((token: string) => {
					let decoded = JWT.decode(token);
					return { header: decoded.protectedHeader, payload: decoded.payload };
				}),
			},
			{
				name: "jose",
				package: "jose",
				run: repeatSync((token: string) => ({
					header: jose.decodeProtectedHeader(token),
					payload: jose.decodeJwt(token),
				})),
			},
			{
				name: "jsonwebtoken",
				package: "jsonwebtoken",
				run: repeatSync((token: string) => {
					let decoded = jsonwebtoken.decode(token, { complete: true })!;
					return { header: decoded.header, payload: decoded.payload };
				}),
			},
			{
				name: "fast-jwt",
				package: "fast-jwt",
				run: repeatSync((token: string) => {
					fast ??= createDecoder({ complete: true });
					let decoded = fast(token) as { header: unknown; payload: unknown };
					return { header: decoded.header, payload: decoded.payload };
				}),
			},
		];
	})(),
});

/**
 * Brings every library's output to one form: a verified token to its claims, a signed token to
 * its header and claims (ECDSA signatures differ on every call), everything else as is.
 *
 * @param output - What a library answered.
 */
function normalize(output: unknown): unknown {
	if (output instanceof JWT) return output.payload;
	if (typeof output === "string" && output.split(".").length === 3) {
		let decoded = jose.decodeJwt(output);
		return { header: jose.decodeProtectedHeader(output), payload: decoded };
	}
	return output;
}

export const SUITE: Suite = {
	layout: "tables",
	cases: [
		VERIFY_HS256_CASE,
		VERIFY_RS256_CASE,
		VERIFY_ES256_CASE,
		VERIFY_EDDSA_CASE,
		SIGN_HS256_CASE,
		SIGN_RS256_CASE,
		SIGN_ES256_CASE,
		DECODE_CASE,
		REJECT_EXPIRED_CASE,
		REJECT_SIGNATURE_CASE,
		REJECT_MALFORMED_CASE,
	],
	verify: (output, reference) => {
		let ours = JSON.stringify(normalize(reference));
		let theirs = JSON.stringify(normalize(output));
		return ours === theirs ? undefined : `answered ${theirs.slice(0, 120)}`;
	},
};
