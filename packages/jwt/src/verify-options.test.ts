/**
 * Covers the checks an OpenID Connect relying party asks `JWT.verify` for beyond the
 * signature: clock tolerance, token age, required claims, several audiences, `auth_time`
 * against `max_age`, and the protected header a verified token carries.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import * as jose from "jose";
import { beforeAll, describe, expect, test } from "vitest";

import { JWK } from "./jwk.js";
import { JWT } from "./jwt.js";

let keys: JWK.KeyPair[];

/** Epoch seconds, the unit every registered time claim is written in. */
function now(): number {
	return Math.floor(Date.now() / 1000);
}

/** @param payload - The claims to sign with the test key. */
function signed(payload: JWT.PayloadInput): Promise<string> {
	return new JWT(payload).sign(JWK.Algorithm.ES256, keys);
}

beforeAll(async () => {
	keys = [await JWK.importKeyPair(await JWK.generateKeyPair(JWK.Algorithm.ES256))];
});

describe("time", () => {
	test("clockTolerance accepts a token just past its expiry", async () => {
		let token = await signed({ exp: now() - 10 });

		await expect(JWT.verify(token, keys)).rejects.toThrow(jose.errors.JWTExpired);
		await expect(JWT.verify(token, keys, { clockTolerance: 30 })).resolves.toBeDefined();
		await expect(JWT.verify(token, keys, { clockTolerance: "30s" })).resolves.toBeDefined();
	});

	test("maxTokenAge refuses a token issued too long ago", async () => {
		let token = await signed({ iat: now() - 600 });

		await expect(JWT.verify(token, keys, { maxTokenAge: 300 })).rejects.toThrow(
			jose.errors.JWTExpired,
		);
		await expect(JWT.verify(token, keys, { maxTokenAge: 900 })).resolves.toBeDefined();
	});
});

describe("claims", () => {
	test("requiredClaims refuses a token missing one", async () => {
		let token = await signed({ sub: "user-123" });

		await expect(JWT.verify(token, keys, { requiredClaims: ["nonce"] })).rejects.toThrow(
			jose.errors.JWTClaimValidationFailed,
		);
	});

	test("an audience list accepts a token for any one of them", async () => {
		let token = await signed({ aud: ["client-b", "api"] });

		await expect(
			JWT.verify(token, keys, { audience: ["client-a", "client-b"] }),
		).resolves.toBeDefined();
		await expect(JWT.verify(token, keys, { audience: ["client-a"] })).rejects.toThrow(
			jose.errors.JWTClaimValidationFailed,
		);
	});
});

describe("maxAuthAge", () => {
	test("accepts an authentication inside the window", async () => {
		let token = await signed({ auth_time: now() - 60 });

		await expect(JWT.verify(token, keys, { maxAuthAge: 300 })).resolves.toBeDefined();
		await expect(JWT.verify(token, keys, { maxAuthAge: "5m" })).resolves.toBeDefined();
	});

	test("refuses an authentication older than the window", async () => {
		let token = await signed({ auth_time: now() - 600 });

		await expect(JWT.verify(token, keys, { maxAuthAge: 300 })).rejects.toMatchObject({
			claim: "auth_time",
			reason: "check_failed",
		});
	});

	test("lets clockTolerance stretch the window", async () => {
		let token = await signed({ auth_time: now() - 320 });

		await expect(
			JWT.verify(token, keys, { maxAuthAge: 300, clockTolerance: 60 }),
		).resolves.toBeDefined();
	});

	test("requires auth_time once a max age is asked for", async () => {
		let token = await signed({ sub: "user-123" });

		await expect(JWT.verify(token, keys)).resolves.toBeDefined();
		await expect(JWT.verify(token, keys, { maxAuthAge: 300 })).rejects.toMatchObject({
			claim: "auth_time",
			reason: "missing",
		});
	});
});

describe("protectedHeader", () => {
	test("carries the verified alg, kid and typ", async () => {
		let verified = await JWT.verify(await signed({ sub: "user-123" }), keys);

		expect(verified.protectedHeader).toEqual({ alg: "ES256", typ: "JWT", kid: keys[0]?.id });
	});

	test("is null on a token built in memory", () => {
		expect(new JWT({ sub: "user-123" }).protectedHeader).toBeNull();
	});

	test("stays out of the claims and their JSON", async () => {
		let verified = await JWT.verify(await signed({ sub: "user-123" }), keys);

		expect(verified.payload).toEqual({ sub: "user-123" });
		expect(Object.keys(verified.toJSON())).not.toContain("protectedHeader");
	});
});
