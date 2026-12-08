/**
 * Covers every supported algorithm end to end: a round trip through each, rejection under
 * the wrong key or a pinned different algorithm, and the defaults that keep HMAC and `none`
 * out of a verifier that never asked for them.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import * as jose from "jose";
import { beforeAll, describe, expect, test } from "vitest";

import { JWK } from "./jwk.js";
import { JWT } from "./jwt.js";

/** Every algorithm signed with a private key. */
const ASYMMETRIC: JWK.AsymmetricAlgorithm[] = [
	JWK.Algorithm.ES256,
	JWK.Algorithm.ES384,
	JWK.Algorithm.ES512,
	JWK.Algorithm.RS256,
	JWK.Algorithm.RS384,
	JWK.Algorithm.RS512,
	JWK.Algorithm.PS256,
	JWK.Algorithm.PS384,
	JWK.Algorithm.PS512,
	JWK.Algorithm.Ed25519,
];

/** Every algorithm keyed by a shared secret. */
const HMAC: JWK.HmacAlgorithm[] = [JWK.Algorithm.HS256, JWK.Algorithm.HS384, JWK.Algorithm.HS512];

/** A client secret long enough for HS512. */
const SECRET = "a-client-secret-that-is-long-enough-for-every-hmac-hash-0123456789";

/** Two independent pairs per algorithm: one signs, the other is the wrong key. */
let pairs = new Map<string, [JWK.KeyPair, JWK.KeyPair]>();

/** @param alg - The algorithm to mint a pair for. */
async function pair(alg: JWK.AsymmetricAlgorithm): Promise<JWK.KeyPair> {
	return await JWK.importKeyPair(await JWK.generateKeyPair(alg));
}

/** An unsecured token (RFC 7519 §6) carrying `sub`. */
function unsecured(): string {
	let encode = (value: object) => jose.base64url.encode(JSON.stringify(value));
	return `${encode({ alg: "none", typ: "JWT" })}.${encode({ sub: "user-123" })}.`;
}

beforeAll(async () => {
	await Promise.all(
		ASYMMETRIC.map(async (alg) => pairs.set(alg, [await pair(alg), await pair(alg)])),
	);
}, 30_000);

describe.each(ASYMMETRIC)("%s", (alg) => {
	test("round-trips through sign and verify", async () => {
		let [keys] = pairs.get(alg) ?? [];
		if (!keys) throw new Error("missing pair");

		let signed = await new JWT({ sub: "user-123" }).sign(alg, [keys]);
		let verified = await JWT.verify(signed, [keys]);

		expect(verified.subject).toBe("user-123");
		expect(verified.protectedHeader?.alg).toBe(alg);
		await expect(JWT.verify(signed, [keys], { algorithms: [alg] })).resolves.toBeDefined();
	});

	test("verifies through a published key set", async () => {
		let [keys] = pairs.get(alg) ?? [];
		if (!keys) throw new Error("missing pair");

		let signed = await new JWT({ sub: "user-123" }).sign(alg, [keys]);
		let resolver = await JWK.importLocal(JWK.toJSON([keys]));

		await expect(JWT.verify(signed, resolver)).resolves.toBeDefined();
	});

	test("is refused under another key of the same algorithm", async () => {
		let [keys, other] = pairs.get(alg) ?? [];
		if (!keys || !other) throw new Error("missing pair");

		let signed = await new JWT({ sub: "user-123" }).sign(alg, [keys]);
		let impostor = { jwk: { ...other.jwk, kid: keys.id } };

		await expect(JWT.verify(signed, [impostor])).rejects.toThrow();
	});

	test("is refused when the verifier pins a different algorithm", async () => {
		let [keys] = pairs.get(alg) ?? [];
		if (!keys) throw new Error("missing pair");

		let signed = await new JWT({ sub: "user-123" }).sign(alg, [keys]);
		let pinned = alg === JWK.Algorithm.ES256 ? JWK.Algorithm.RS256 : JWK.Algorithm.ES256;

		await expect(JWT.verify(signed, [keys], { algorithms: [pinned] })).rejects.toThrow(
			jose.errors.JOSEAlgNotAllowed,
		);
	});

	test("signs with the private key as a PKCS#8 PEM", async () => {
		let serialized = await JWK.generateKeyPair(alg);
		let keys = await JWK.importKeyPair(serialized);

		let signed = await new JWT({ sub: "user-123" }).signWith(serialized.privateKey, { alg });

		await expect(JWT.verify(signed, [keys])).resolves.toBeDefined();
	});
});

describe.each(HMAC)("%s", (alg) => {
	test("round-trips with a text secret the caller opted into", async () => {
		let signed = await new JWT({ sub: "user-123" }).signWith(SECRET, { alg });
		let verified = await JWT.verify(signed, SECRET, { algorithms: [alg] });

		expect(verified.subject).toBe("user-123");
		expect(verified.protectedHeader?.alg).toBe(alg);
	});

	test("keys a text secret with its UTF-8 bytes", async () => {
		let bytes = new TextEncoder().encode(SECRET);
		let signed = await new JWT({ sub: "user-123" }).signWith(bytes, { alg });

		await expect(JWT.verify(signed, SECRET, { algorithms: [alg] })).resolves.toBeDefined();
	});

	test("is refused when the verifier did not list HMAC", async () => {
		let signed = await new JWT({ sub: "user-123" }).signWith(SECRET, { alg });

		await expect(JWT.verify(signed, SECRET)).rejects.toThrow(jose.errors.JOSEAlgNotAllowed);
	});

	test("is refused under another secret", async () => {
		let signed = await new JWT({ sub: "user-123" }).signWith(SECRET, { alg });

		await expect(JWT.verify(signed, `${SECRET}!`, { algorithms: [alg] })).rejects.toThrow(
			jose.errors.JWSSignatureVerificationFailed,
		);
	});

	test("is refused when the verifier pins another HMAC", async () => {
		let signed = await new JWT({ sub: "user-123" }).signWith(SECRET, { alg });
		let pinned = alg === JWK.Algorithm.HS256 ? JWK.Algorithm.HS512 : JWK.Algorithm.HS256;

		await expect(JWT.verify(signed, SECRET, { algorithms: [pinned] })).rejects.toThrow(
			jose.errors.JOSEAlgNotAllowed,
		);
	});

	test("has no key pair to generate", async () => {
		await expect(JWK.generateKeyPair(alg)).rejects.toThrow(/shared secret/);
	});
});

describe("refusals no option lifts", () => {
	test("an unsecured token fails by default", async () => {
		let [keys] = pairs.get(JWK.Algorithm.ES256) ?? [];
		if (!keys) throw new Error("missing pair");

		await expect(JWT.verify(unsecured(), [keys])).rejects.toThrow();
	});

	test("an unsecured token fails even when `none` is listed", async () => {
		let [keys] = pairs.get(JWK.Algorithm.ES256) ?? [];
		if (!keys) throw new Error("missing pair");

		await expect(JWT.verify(unsecured(), [keys], { algorithms: ["none"] })).rejects.toThrow();
		await expect(
			JWT.verify(unsecured(), SECRET, { algorithms: ["none", "HS256"] }),
		).rejects.toThrow();
	});

	test("a token keyed with a public key as an HMAC secret fails against the key pair", async () => {
		let [keys] = pairs.get(JWK.Algorithm.RS256) ?? [];
		if (!keys) throw new Error("missing pair");

		let publicPem = await jose.exportSPKI(keys.public);
		let forged = await new JWT({ sub: "admin" }).signWith(publicPem, {
			alg: JWK.Algorithm.HS256,
			header: { kid: keys.id },
		});

		await expect(JWT.verify(forged, [keys])).rejects.toThrow(jose.errors.JOSEAlgNotAllowed);
	});
});

test("the deprecated EdDSA name still signs and verifies as Ed25519", async () => {
	let [keys] = pairs.get(JWK.Algorithm.Ed25519) ?? [];
	if (!keys) throw new Error("missing pair");

	let signed = await new JWT({ sub: "user-123" }).signWith(keys.private, { alg: "EdDSA" });

	await expect(
		JWT.verify(signed, [keys], { algorithms: [JWK.Algorithm.Ed25519] }),
	).resolves.toBeDefined();
});
