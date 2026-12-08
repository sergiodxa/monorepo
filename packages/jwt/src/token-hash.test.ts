/**
 * Covers `tokenHash`, the OpenID Connect `at_hash`/`c_hash` value, against the examples in
 * OpenID Connect Core and the half-hash length every `alg` family produces.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { expect, test } from "vitest";

import { tokenHash } from "./token-hash.js";

test("matches the at_hash in OpenID Connect Core Appendix A.4", async () => {
	await expect(tokenHash("jHkWEdUXMU1BwAsC4vtUsZwnNvTIxEl0z9K3vx5KF0Y", "RS256")).resolves.toBe(
		"77QmUPtjPfzWtF2AnpK9RQ",
	);
});

test("matches the c_hash in OpenID Connect Core Appendix A.4", async () => {
	await expect(
		tokenHash("Qcb0Orv1zh30vL1MPRsbm-diHiMwcLyZvn1arpZv-Jxf_11jnpEX3Tgfvk", "RS256"),
	).resolves.toBe("LDktKdoQak3Pk0cnXxCltA");
});

test.each([
	["ES256", 22],
	["PS256", 22],
	["HS256", 22],
	["ES384", 32],
	["RS384", 32],
	["ES512", 43],
	["PS512", 43],
	["Ed25519", 43],
	["EdDSA", 43],
])("hashes under %s to %i base64url characters", async (alg, length) => {
	await expect(tokenHash("access-token", alg)).resolves.toHaveLength(length);
});

test("refuses an alg with no hash on record", async () => {
	await expect(tokenHash("access-token", "none")).rejects.toThrow(TypeError);
});
