/**
 * Runs the RFC 7914 vectors inside workerd through `#platform/scrypt`, which must resolve the
 * native variant there, and hashes a password through the package root, so a Worker keeps
 * deriving with the runtime's own scrypt.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import { unwrap } from "@sdxc/result";
import { describe, expect, test } from "vitest";

import platform from "#platform/scrypt";

import { Hex } from "../encoding.js";
import { password } from "../index.js";
import { toBytes } from "../lib/bytes.js";

import { SCRYPT_VECTORS } from "./scrypt.cases.js";

describe("#platform/scrypt on workerd", () => {
	test("resolves the node variant", () => {
		expect(platform.variant).toBe("node");
	});

	test.each(SCRYPT_VECTORS)("derives $name", async (vector) => {
		let derived = await platform.scrypt(
			toBytes(vector.secret),
			toBytes(vector.salt),
			vector.length,
			vector.cost,
		);
		expect(Hex.encode(unwrap(derived))).toBe(vector.expected);
	});

	test("hashes a password and verifies it through the package root", async () => {
		let stored = unwrap(await password.hash("correct horse"));
		expect(unwrap(await password.verify(stored, "correct horse"))).toBe(true);
		expect(unwrap(await password.verify(stored, "wrong horse"))).toBe(false);
	});
});
