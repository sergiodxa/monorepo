/**
 * Tests for the wiki's links: the base paths an app may mount it at, language prefixes and encoding.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import { createAddresses } from "./addresses.js";

describe("createAddresses", () => {
	test.each([
		["/wiki", "/wiki", "/wiki/caves"],
		["/wiki/", "/wiki", "/wiki/caves"],
		["docs", "/docs", "/docs/caves"],
		["/", "/", "/caves"],
	])("mounts at %s", (base, home, page) => {
		let addresses = createAddresses({ base, fallback: "en" });

		expect(addresses.home("en")).toBe(home);
		expect(addresses.page("caves", "en")).toBe(page);
	});

	test("prefixes every language but the fallback", () => {
		expect(createAddresses({ base: "/", fallback: "en" }).home("es")).toBe("/es");
		expect(createAddresses({ base: "/wiki", fallback: "en" }).page("caves", "es")).toBe(
			"/wiki/es/caves",
		);
		expect(createAddresses({ base: "/wiki", fallback: "ja" }).page("caves", "ja")).toBe(
			"/wiki/caves",
		);
	});

	test("encodes each segment and keeps the slashes between them", () => {
		let addresses = createAddresses({ base: "/wiki", fallback: "en" });

		expect(addresses.page("enemies/what?", "en")).toBe("/wiki/enemies/what%3F");
		expect(addresses.page("洞窟", "en")).toBe("/wiki/%E6%B4%9E%E7%AA%9F");
	});
});
