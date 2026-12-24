/**
 * Tests for trimming slashes: which ones go, and that a long run of them inside a text stays cheap.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import { createAddresses } from "./addresses.js";
import { trimSlashes } from "./slashes.js";

/** Long enough that a scan restarting at every slash takes many seconds. */
const LONG_RUN = "/".repeat(300_000);

describe("trimSlashes", () => {
	test.each([
		["", ""],
		["/", ""],
		["///", ""],
		["caves", "caves"],
		["/caves", "caves"],
		["caves/", "caves"],
		["//guides//caves//", "guides//caves"],
	])("trims %j to %j", (text, trimmed) => {
		expect(trimSlashes(text)).toBe(trimmed);
	});

	test("takes a long run of slashes inside a text in linear time", () => {
		let started = performance.now();

		expect(trimSlashes(`a${LONG_RUN}b`)).toBe(`a${LONG_RUN}b`);
		expect(createAddresses({ base: `a${LONG_RUN}b`, fallback: "en" }).base).toBe(`/a${LONG_RUN}b`);

		expect(performance.now() - started).toBeLessThan(1000);
	});
});
