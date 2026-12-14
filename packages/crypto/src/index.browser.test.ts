/**
 * Imports the package root in Chromium and runs it, so a browser bundle of `@sdxc/crypto`
 * keeps loading: every module the root reaches resolves to Web APIs there, password hashing
 * included.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import { unwrap } from "@sdxc/result";
import { describe, expect, test } from "vitest";

import platform from "#platform/scrypt";

import { Hex, password, sha256 } from "./index.js";

describe("@sdxc/crypto in a browser", () => {
	test("digests through the package root", async () => {
		let digest = unwrap(await sha256("abc"));
		expect(Hex.encode(digest)).toBe(
			"ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad",
		);
	});

	test("derives passwords with the Web Crypto scrypt", () => {
		expect(platform.variant).toBe("web");
	});

	test("hashes a password and verifies it", async () => {
		let stored = unwrap(await password.hash("correct horse"));
		expect(password.recognizes(stored)).toBe(true);
		expect(unwrap(await password.verify(stored, "correct horse"))).toBe(true);
		expect(unwrap(await password.verify(stored, "wrong horse"))).toBe(false);
	}, 30_000);
});
