/**
 * Tests for how a new passkey is named from the browser that enrolled it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import { passkeyName } from "~/app/services/passkeys";
import { IPHONE_SAFARI } from "~/app/test/passkeys";

describe("passkeyName", () => {
	test("names the browser and the system", () => {
		expect(passkeyName(IPHONE_SAFARI)).toMatch(/Safari on iOS$/);
	});

	test("falls back to a generic name for an empty header", () => {
		expect(passkeyName(null)).toBe("Passkey");
	});
});
