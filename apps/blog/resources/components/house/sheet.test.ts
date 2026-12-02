/**
 * Tests for the paper a post page is read on: each kind gets the material its room shelves it
 * as, and an article reads on plain ivory paper.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import { sheetOf } from "~/resources/components/house/sheet";

describe("sheetOf", () => {
	test("gives each kind the paper its room draws it as", () => {
		expect(sheetOf("til")).toBe("ruled");
		expect(sheetOf("tutorials")).toBe("manual");
		expect(sheetOf("notes")).toBe("postcard");
		expect(sheetOf("releases")).toBe("graph");
		expect(sheetOf("chapters")).toBe("page");
	});

	test("reads an article on ivory paper", () => {
		expect(sheetOf("articles")).toBe("paper");
	});
});
