/**
 * Tests for reading what a registry withheld: a field on its own, and a contact redacted whole,
 * which hides each of its fields.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import { hiddenByRegistry } from "~/app/services/registration-redaction";

describe("hiddenByRegistry", () => {
	test("answers for a redacted field, or one of a contact redacted whole", () => {
		expect(
			hiddenByRegistry(["registrant.name"], ["registrant.name", "registrant.organization"]),
		).toBe(true);
		expect(hiddenByRegistry(["registrant.contact"], ["registrant.organization"])).toBe(true);
		expect(hiddenByRegistry(["technical.name"], ["registrant.name"])).toBe(false);
		expect(hiddenByRegistry(null, ["registrant.name"])).toBe(false);
	});
});
