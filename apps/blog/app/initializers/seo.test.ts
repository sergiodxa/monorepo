/**
 * The SEO instance resolves every node against the canonical origin.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import { seo } from "~/app/initializers/seo";

describe("seo", () => {
	test("resolves application URLs against the canonical origin", () => {
		let node = seo.schema.softwareApplication({
			name: "Wakaba",
			applicationCategory: "EducationalApplication",
			url: "/apps/wakaba",
		});
		expect(node.url).toBe("https://sergiodxa.com/apps/wakaba");
	});
});
