/**
 * Covers `JWT.signWith`, signing with keys the caller already holds: a JWK with and without
 * `kid`/`alg`, a `CryptoKey`, an `oct` JWK, and the header parameters `client_secret_jwt`,
 * `private_key_jwt`, JAR and DPoP need.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import * as jose from "jose";
import { beforeAll, describe, expect, test } from "vitest";

import { JWK } from "./jwk.js";
import { JWT } from "./jwt.js";

/** A JAR request object (RFC 9101), typed so it never passes as another kind of token. */
class RequestObject extends JWT {
	static override type = "oauth-authz-req+jwt";
}

let keys: JWK.KeyPair;
let privateJwk: jose.JWK;

beforeAll(async () => {
	let generated = await jose.generateKeyPair(JWK.Algorithm.PS256, { extractable: true });
	privateJwk = await jose.exportJWK(generated.privateKey);
	let serialized = await JWK.generateKeyPair(JWK.Algorithm.PS256);
	keys = await JWK.importKeyPair({
		...serialized,
		publicKey: await jose.exportSPKI(generated.publicKey),
		privateKey: await jose.exportPKCS8(generated.privateKey),
	});
});

describe("the key", () => {
	test("a private JWK without kid or alg signs, with no kid in the header", async () => {
		let signed = await new JWT({ sub: "client" }).signWith(privateJwk, { alg: "PS256" });

		expect(jose.decodeProtectedHeader(signed)).toEqual({ alg: "PS256", typ: "JWT" });
		await expect(JWT.verify(signed, [{ jwk: publicOf(keys) }])).resolves.toBeDefined();
	});

	test("a private JWK's own kid becomes the header kid", async () => {
		let signed = await new JWT({ sub: "client" }).signWith(
			{ ...privateJwk, kid: "client-key-1", alg: "PS256" },
			{ alg: "PS256" },
		);

		expect(jose.decodeProtectedHeader(signed).kid).toBe("client-key-1");
	});

	test("a JWK for another algorithm is refused", async () => {
		await expect(
			new JWT({}).signWith({ ...privateJwk, alg: "RS256" }, { alg: "PS256" }),
		).rejects.toThrow(/cannot sign with PS256/);
	});

	test("a CryptoKey signs as it is", async () => {
		let signed = await new JWT({ sub: "client" }).signWith(keys.private, { alg: "PS256" });

		expect(jose.decodeProtectedHeader(signed).kid).toBeUndefined();
		await expect(JWT.verify(signed, [keys])).resolves.toBeDefined();
	});

	test("an oct JWK keys HMAC", async () => {
		let k = jose.base64url.encode(new TextEncoder().encode("a-shared-secret-of-thirty-two-b!"));
		let signed = await new JWT({ sub: "client" }).signWith(
			{ kty: "oct", k },
			{ alg: JWK.Algorithm.HS256 },
		);

		await expect(
			JWT.verify(signed, "a-shared-secret-of-thirty-two-b!", { algorithms: ["HS256"] }),
		).resolves.toBeDefined();
	});

	test("a secret given under an asymmetric algorithm is refused", async () => {
		await expect(
			new JWT({}).signWith(new Uint8Array(32), { alg: JWK.Algorithm.ES256 }),
		).rejects.toThrow(TypeError);
	});
});

describe("the header", () => {
	test("carries the class's typ, so a request object verifies as one", async () => {
		let signed = await new RequestObject({ client_id: "client" }).signWith(privateJwk, {
			alg: "PS256",
		});

		expect(jose.decodeProtectedHeader(signed).typ).toBe("oauth-authz-req+jwt");
		await expect(
			RequestObject.verify(signed, async () => keys.public, { algorithms: ["PS256"] }),
		).resolves.toBeDefined();
	});

	test("takes a typ and kid of the caller's own", async () => {
		let signed = await new JWT({}).signWith(privateJwk, {
			alg: "PS256",
			header: { typ: "dpop+jwt", kid: "chosen" },
		});

		expect(jose.decodeProtectedHeader(signed)).toEqual({
			alg: "PS256",
			typ: "dpop+jwt",
			kid: "chosen",
		});
	});

	test("leaves typ and kid out when they are null", async () => {
		let signed = await new JWT({}).signWith(
			{ ...privateJwk, kid: "client-key-1" },
			{ alg: "PS256", header: { typ: null, kid: null } },
		);

		expect(jose.decodeProtectedHeader(signed)).toEqual({ alg: "PS256" });
	});

	test("carries extra parameters, such as an embedded public key", async () => {
		let signed = await new JWT({}).signWith(privateJwk, {
			alg: "PS256",
			header: { jwk: publicOf(keys) },
		});

		await expect(JWT.verifyEmbedded(signed)).resolves.toMatchObject({ jwk: publicOf(keys) });
	});
});

test("the static form signs the same way", async () => {
	let signed = await JWT.signWith(new JWT({ sub: "client" }), "a-client-secret", {
		alg: JWK.Algorithm.HS512,
	});

	let verified = await JWT.verify(signed, "a-client-secret", { algorithms: ["HS512"] });
	expect(verified.subject).toBe("client");
});

/** The public members of a pair's JWK, without `kid` or `use`. */
function publicOf(pair: JWK.KeyPair): jose.JWK {
	let { kty, n, e } = pair.jwk;
	return { kty, n, e };
}
