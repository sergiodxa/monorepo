/**
 * Holds `JWT.verify` to jose's verdict over thousands of mutated tokens: every character
 * replaced, inserted or dropped, segments swapped and headers rewritten, under HMAC, RSA,
 * ECDSA and Ed25519, so any faster path answers exactly what jose answers.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import * as jose from "jose";
import { beforeAll, describe, expect, test } from "vitest";

import { JWK } from "./jwk.js";
import { JWT } from "./jwt.js";

/** The instant the checks run at, in epoch seconds. */
const NOW = 1_800_000_000;

/** The HMAC secret. */
const SECRET = "a-client-secret-that-is-long-enough-for-every-hmac-hash-0123456789";

/** Characters a mutation writes: the base64url alphabet and the ones a token must not hold. */
const CHARACTERS = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_+/=. é\n";

/** Mutated tokens per algorithm. */
const ROUNDS = 600;

/**
 * A seeded generator (mulberry32), so a failure reproduces.
 *
 * @param seed - The seed.
 */
function random(seed: number): () => number {
	let state = seed;
	return () => {
		state = (state + 0x6d2b79f5) | 0;
		let t = Math.imul(state ^ (state >>> 15), 1 | state);
		t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
		return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
	};
}

/** @param value - A header or claim set. */
function segment(value: unknown): string {
	return jose.base64url.encode(JSON.stringify(value));
}

/**
 * One random edit of a token.
 *
 * @param token - The token.
 * @param next - The random source.
 * @param headers - Alternative header segments to swap in.
 */
function mutate(token: string, next: () => number, headers: string[]): string {
	let pick = <T>(items: readonly T[]): T => items[Math.floor(next() * items.length)] as T;
	let at = Math.floor(next() * (token.length + 1));
	let character = pick(CHARACTERS.split(""));
	let parts = token.split(".");
	switch (Math.floor(next() * 6)) {
		case 0:
			return token.slice(0, at) + character + token.slice(at + 1);
		case 1:
			return token.slice(0, at) + character + token.slice(at);
		case 2:
			return token.slice(0, at) + token.slice(at + 1);
		case 3:
			return [pick(headers), ...parts.slice(1)].join(".");
		case 4:
			return [parts[0], parts[2], parts[1]].join(".");
		default:
			return token;
	}
}

/** What a verification answered, as a caller observes it. */
async function settle(call: () => Promise<unknown>): Promise<unknown> {
	try {
		let result = (await call()) as { payload: unknown; protectedHeader: unknown };
		return { payload: result.payload, header: result.protectedHeader };
	} catch (error) {
		let e = error as Error & { code?: unknown; claim?: unknown; reason?: unknown };
		return { name: e.name, code: e.code, message: e.message, claim: e.claim, reason: e.reason };
	}
}

/** The claims every token starts from. */
const CLAIMS = { iss: "https://id.example.com", sub: "user-1", aud: "c", iat: NOW, exp: NOW + 60 };

/** Option sets each token is verified under, beyond the algorithm. */
const OPTION_SETS: JWT.VerifyOptions[] = [
	{},
	{ issuer: "https://id.example.com", audience: "c" },
	{ issuer: "https://other.example.com" },
	{ clockTolerance: "1m", maxTokenAge: 30, subject: "user-1" },
	{ requiredClaims: ["nonce"] },
	{ typ: "at+jwt" },
];

interface Subject {
	name: string;
	alg: string;
	token: string;
	ours: JWT.VerificationInput;
	theirs: jose.CryptoKey | Uint8Array | jose.JWTVerifyGetKey;
}

let subjects: Subject[] = [];

beforeAll(async () => {
	let hs = await new JWT(CLAIMS).signWith(SECRET, { alg: "HS256" });
	subjects.push({
		name: "HS256",
		alg: "HS256",
		token: hs,
		ours: SECRET,
		theirs: new TextEncoder().encode(SECRET),
	});
	for (let alg of [JWK.Algorithm.RS256, JWK.Algorithm.ES256, JWK.Algorithm.Ed25519] as const) {
		let pair = await JWK.importKeyPair(await JWK.generateKeyPair(alg));
		let resolver = await JWK.importLocal({ keys: [pair.jwk] });
		subjects.push({
			name: alg,
			alg,
			token: await new JWT(CLAIMS).sign(alg, [pair]),
			ours: resolver,
			theirs: jose.createLocalJWKSet({ keys: [pair.jwk] }),
		});
		subjects.push({
			name: `${alg} key list`,
			alg,
			token: await new JWT(CLAIMS).sign(alg, [pair]),
			ours: [pair],
			theirs: jose.createLocalJWKSet({ keys: [pair.jwk] }),
		});
	}
}, 30_000);

describe("JWT.verify answers what jose answers", () => {
	test.each([0, 1, 2, 3, 4, 5, 6])("subject %i", async (index) => {
		let subject = subjects[index];
		if (!subject) throw new Error("missing subject");
		let next = random(index + 1);
		let headers = [
			segment({ alg: subject.alg }),
			segment({ alg: "none" }),
			segment({ alg: subject.alg, crit: ["b64"], b64: true }),
			segment({ alg: subject.alg, typ: "at+jwt" }),
			segment({ alg: "HS256" }),
		];
		let mismatches: unknown[] = [];
		for (let round = 0; round < ROUNDS; round++) {
			let token = round === 0 ? subject.token : mutate(subject.token, next, headers);
			let options = {
				...OPTION_SETS[round % OPTION_SETS.length],
				algorithms: [subject.alg],
				currentDate: new Date(NOW * 1000),
			};
			let ours = await settle(() =>
				JWT.verify(token, subject.ours, options).then((jwt) => ({
					payload: jwt.payload,
					protectedHeader: jwt.protectedHeader,
				})),
			);
			let aliases = subject.alg === "Ed25519" ? ["Ed25519", "EdDSA"] : [subject.alg];
			let theirs = await settle(() =>
				jose.jwtVerify(token, subject.theirs as Uint8Array, { ...options, algorithms: aliases }),
			);
			if (JSON.stringify(ours) !== JSON.stringify(theirs)) mismatches.push({ token, ours, theirs });
		}
		expect(mismatches).toEqual([]);
	});
});
