/**
 * Tests the split between stored pages and Worker paths, so a crawl cannot write a file
 * that would hide search, a social card, or a demo redirect.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import { isStaticPath, staticFilePath } from "~/config/static-assets";

describe("isStaticPath", () => {
	test("stores bundle pages and their markdown twins", () => {
		expect(isStaticPath("/")).toBe(true);
		expect(isStaticPath("/docs/getting-started/what-these-are")).toBe(true);
		expect(isStaticPath("/docs/getting-started/what-these-are.md")).toBe(true);
		expect(isStaticPath("/pkg/result")).toBe(true);
		expect(isStaticPath("/showcase/delta")).toBe(true);
		expect(isStaticPath("/llms.txt")).toBe(true);
	});

	test("leaves live and query-driven paths on the Worker", () => {
		expect(isStaticPath("/showcase")).toBe(false);
		expect(isStaticPath("/search")).toBe(false);
		expect(isStaticPath("/stats")).toBe(false);
		expect(isStaticPath("/docs/contact")).toBe(false);
		expect(isStaticPath("/frames/sponsors")).toBe(false);
		expect(isStaticPath("/pkg/result.png")).toBe(false);
		expect(isStaticPath("/showcase/delta/demo")).toBe(false);
		expect(isStaticPath("/pkg/icons/gallery")).toBe(false);
		expect(isStaticPath("/pkg/icons/gallery.md")).toBe(false);
		expect(isStaticPath("/health")).toBe(false);
	});
});

describe("staticFilePath", () => {
	test("writes HTML beside the path Cloudflare matches without a trailing slash", () => {
		expect(staticFilePath("/")).toBe("index.html");
		expect(staticFilePath("/docs")).toBe("docs.html");
		expect(staticFilePath("/pkg/result")).toBe("pkg/result.html");
		expect(staticFilePath("/llms.txt")).toBe("llms.txt");
		expect(staticFilePath("/pkg/result.md")).toBe("pkg/result.md");
	});
});
