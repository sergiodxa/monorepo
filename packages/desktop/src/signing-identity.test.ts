/**
 * Which keychain certificate a build signs with when `--sign` is left out, read from
 * `security find-identity` output.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import { pickIdentity } from "./signing-identity.js";

/** A `security find-identity` line for a certificate named `name` with SHA-1 `hash`. */
function line(index: number, hash: string, name: string): string {
	return `  ${index}) ${hash} "${name}"`;
}

describe("pickIdentity", () => {
	test("prefers an Apple Development certificate over a Developer ID one", () => {
		let output = [
			line(1, "A".repeat(40), "Developer ID Application: Example Inc. (TEAM123456)"),
			line(2, "B".repeat(40), "Apple Development: Jane Doe (TEAM123456)"),
			"     2 valid identities found",
		].join("\n");

		expect(pickIdentity(output)).toEqual({
			hash: "B".repeat(40),
			name: "Apple Development: Jane Doe (TEAM123456)",
		});
	});

	test("falls back to a Developer ID certificate", () => {
		let output = line(1, "A".repeat(40), "Developer ID Application: Example Inc. (TEAM123456)");

		expect(pickIdentity(output)?.hash).toBe("A".repeat(40));
	});

	test("ignores certificates a build cannot sign an app with", () => {
		let output = [
			line(1, "C".repeat(40), "Apple Distribution: Example Inc. (TEAM123456)"),
			line(2, "D".repeat(40), "Developer ID Installer: Example Inc. (TEAM123456)"),
			"     2 valid identities found",
		].join("\n");

		expect(pickIdentity(output)).toBeNull();
	});

	test("finds nothing in an empty keychain", () => {
		expect(pickIdentity("     0 valid identities found\n")).toBeNull();
	});
});
