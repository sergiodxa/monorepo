/**
 * Reading a `datetime-local` value from the CMS as the instant the author meant: the value is
 * in their zone, the offset says how far that is from UTC, and a blank value means now.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import { instantOf } from "~/app/http/validators/cms/story";

/** The moment a blank value stands for. */
const NOW = new Date("2026-12-17T12:00:00.000Z");

describe("instantOf", () => {
	test("reads a local time west of UTC", () => {
		expect(instantOf("2026-12-20T18:00", "300", NOW)).toBe("2026-12-20T23:00:00.000Z");
	});

	test("reads a local time east of UTC", () => {
		expect(instantOf("2026-12-20T18:00", "-60", NOW)).toBe("2026-12-20T17:00:00.000Z");
	});

	test("reads a blank value as now and refuses anything else", () => {
		expect(instantOf("", "0", NOW)).toBe(NOW.toISOString());
		expect(instantOf("next friday", "0", NOW)).toBeNull();
	});
});
