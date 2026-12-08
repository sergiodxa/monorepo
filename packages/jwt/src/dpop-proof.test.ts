/**
 * Covers `DPoPProof.issue`: every asymmetric algorithm, the claims RFC 9449 §4.2 requires,
 * and a proof verifying against the key its own header carries.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import * as jose from "jose";
import { describe, expect, test } from "vitest";

import { DPoPProof } from "./dpop-proof.js";
import { JWK } from "./jwk.js";

/** Every algorithm a DPoP key can sign under; RFC 9449 §4.2 rules out HMAC. */
const ALGORITHMS: JWK.AsymmetricAlgorithm[] = [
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

describe.each(ALGORITHMS)("%s", (alg) => {
	test("signs a proof that verifies against its embedded key", async () => {
		let keyPair = await JWK.importKeyPair(await JWK.generateKeyPair(alg));

		let proof = await DPoPProof.issue(keyPair, { method: "post", url: "https://as.test/token" });
		let { token, jwk } = await DPoPProof.verifyEmbedded(proof);

		expect(token.method).toBe("POST");
		expect(token.uri).toBe("https://as.test/token");
		expect(token.protectedHeader).toMatchObject({ alg, typ: "dpop+jwt" });
		await expect(JWK.thumbprintOrThrow(jwk)).resolves.toBe(
			await JWK.thumbprintOrThrow(keyPair.jwk),
		);
	});
});

describe("claims", () => {
	test("strip the query and fragment from htu", async () => {
		let keyPair = await JWK.importKeyPair(await JWK.generateKeyPair(JWK.Algorithm.ES256));

		let proof = await DPoPProof.issue(keyPair, {
			method: "GET",
			url: new URL("https://api.test/resource?id=1#top"),
		});

		expect(DPoPProof.decode(proof).uri).toBe("https://api.test/resource");
	});

	test("fill a fresh jti and the current iat on every proof", async () => {
		let keyPair = await JWK.importKeyPair(await JWK.generateKeyPair(JWK.Algorithm.ES256));
		let request = { method: "GET", url: "https://api.test/resource" };

		let first = DPoPProof.decode(await DPoPProof.issue(keyPair, request));
		let second = DPoPProof.decode(await DPoPProof.issue(keyPair, request));

		expect(first.id).toEqual(expect.any(String));
		expect(first.id).not.toBe(second.id);
		expect(Math.abs((first.issuedAt?.getTime() ?? 0) - Date.now())).toBeLessThan(5000);
	});

	test("carry the server's nonce and the access token's hash when given", async () => {
		let keyPair = await JWK.importKeyPair(await JWK.generateKeyPair(JWK.Algorithm.ES256));

		let proof = DPoPProof.decode(
			await DPoPProof.issue(keyPair, {
				method: "GET",
				url: "https://api.test/resource",
				nonce: "server-nonce",
				accessToken: "Kz~8mXK1EalYznwH-LC-1fBAo.4Ljp~zsPE_NeO.gxU",
			}),
		);

		expect(proof.nonce).toBe("server-nonce");
		expect(proof.accessTokenHash).toBe("fUHyO2r2Z3DZ53EsNrWBb0xWXoaNy59IiKCAqksmQEo");
	});

	test("leave nonce and ath out when not given", async () => {
		let keyPair = await JWK.importKeyPair(await JWK.generateKeyPair(JWK.Algorithm.ES256));

		let proof = await DPoPProof.issue(keyPair, { method: "GET", url: "https://api.test/" });

		expect(Object.keys(jose.decodeJwt(proof)).sort()).toEqual(["htm", "htu", "iat", "jti"]);
	});
});
