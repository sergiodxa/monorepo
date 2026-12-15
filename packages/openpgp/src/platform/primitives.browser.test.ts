/**
 * Runs the shared primitives cases inside Chromium through `#platform/primitives`, which must
 * resolve the `web` variant there, and signs and verifies through the package's public API.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import { isSuccess, unwrap } from "@sdxc/result";
import { describe, expect, test } from "vitest";

import platform from "#platform/primitives";

import { generateKey, readPublicKey, signDetached, verifyDetached } from "../index.js";

import { PRIMITIVES_CASES } from "./primitives.cases.js";

describe("#platform/primitives on Chromium", () => {
	test("resolves the web variant", () => {
		expect(platform.variant).toBe("web");
	});

	test.each(PRIMITIVES_CASES)("computes $name", async ({ run }) => {
		let { actual, expected } = await run(platform);
		expect(actual).toBe(expected);
	});

	test("signs and verifies through the public API", async () => {
		let key = unwrap(await generateKey({ version: 4, userId: "Alice <alice@example.com>" }));
		let certificate = unwrap(await readPublicKey(key.publicKey.armor()));
		let signed = unwrap(await signDetached("payload", key));
		expect(isSuccess(await verifyDetached("payload", signed.armored, certificate))).toBe(true);
		expect(isSuccess(await verifyDetached("payloaD", signed.armored, certificate))).toBe(false);
	});
});
