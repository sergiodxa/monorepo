/**
 * Covers `JWT.decode`: the protected header it exposes before any key is chosen, and the
 * single `MalformedJWTError` every shape of unreadable input throws.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import * as jose from "jose";
import { describe, expect, test } from "vitest";

import { JWK } from "./jwk.js";
import { JWT } from "./jwt.js";
import { MalformedJWTError } from "./malformed-jwt-error.js";

/** @param value - JSON to encode as one base64url segment. */
function segment(value: unknown): string {
	return jose.base64url.encode(JSON.stringify(value));
}

test("exposes the header, so a caller picks a key by kid before verifying", async () => {
	let token = await new JWT({ sub: "user-123" }).signWith("a-client-secret", {
		alg: JWK.Algorithm.HS256,
		header: { kid: "key-2" },
	});

	let decoded = JWT.decode(token);

	expect(decoded.subject).toBe("user-123");
	expect(decoded.protectedHeader).toEqual({ alg: "HS256", typ: "JWT", kid: "key-2" });
});

describe("throws MalformedJWTError", () => {
	let header = segment({ alg: "ES256" });
	let claims = segment({ sub: "user-123" });

	test.each([
		["no separators", "not-a-token"],
		["two segments", `${header}.${claims}`],
		["four segments", `${header}.${claims}.sig.extra`],
		["a claim set that is not base64url", `${header}.!!!.sig`],
		["a claim set that is not JSON", `${header}.${jose.base64url.encode("nope")}.sig`],
		["a claim set that is not an object", `${header}.${segment([1, 2])}.sig`],
		["a header that is not an object", `${segment("ES256")}.${claims}.sig`],
		["a header that is not base64url", `!!!.${claims}.sig`],
	])("for %s", (_, token) => {
		expect(() => JWT.decode(token)).toThrow(MalformedJWTError);
	});

	test("with the parse failure as its cause", () => {
		let error = (() => {
			try {
				JWT.decode("a.b");
			} catch (caught) {
				return caught;
			}
		})();

		expect(error).toBeInstanceOf(MalformedJWTError);
		expect((error as MalformedJWTError).cause).toBeInstanceOf(jose.errors.JWTInvalid);
	});
});
