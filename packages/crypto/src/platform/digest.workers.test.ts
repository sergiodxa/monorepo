/**
 * Runs the shared digest cases inside workerd through `#platform/digest`, which must resolve the
 * native variant there under `nodejs_compat`, and hashes through `@sdxc/crypto/sync`, so a
 * Worker keeps computing with the runtime's own `node:crypto`.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import { describe, expect, test } from "vitest";

import platform from "#platform/digest";

import { Hex } from "../encoding.js";
import { hmac, md5 } from "../sync.js";

import { DIGEST_CASES } from "./digest.cases.js";

describe("#platform/digest on workerd", () => {
	test("resolves the node variant", () => {
		expect(platform.variant).toBe("node");
	});

	test.each(DIGEST_CASES)("computes $name", ({ run }) => {
		let { actual, expected } = run(platform);
		expect(actual).toBe(expected);
	});

	test("hashes and signs through @sdxc/crypto/sync", () => {
		expect(Hex.encode(md5(""))).toBe("d41d8cd98f00b204e9800998ecf8427e");
		expect(Hex.encode(hmac("sha256", "key", "The quick brown fox jumps over the lazy dog"))).toBe(
			"f7bc83f430538424b13298e6aa6fb143ef4d59a14946175997479dbc2d1a3cd8",
		);
	});
});
