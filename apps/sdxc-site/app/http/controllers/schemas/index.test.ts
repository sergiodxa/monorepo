/**
 * Tests `GET /schemas` and the list it reads through the real router: every address the list
 * names answers a JSON Schema, and the page links each one with its package.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { parseDocument } from "@sdxc/html/document";
import { unwrap } from "@sdxc/result";
import { describe, expect, test } from "vitest";

import { pkgHref } from "~/app/services/package-sites";
import { findPackage } from "~/app/services/packages";
import { fetchApp } from "~/app/test/router";
import { absoluteUrl } from "~/config/constants";
import { PUBLISHED_SCHEMAS } from "~/resources/content/schemas";
import routes from "~/routes/web";

describe("PUBLISHED_SCHEMAS", () => {
	test("lists every schema route the site declares", () => {
		let served = Object.values(routes.schemas)
			.map((route) => route.href())
			.filter((href) => href !== routes.schemas.index.href());

		expect(PUBLISHED_SCHEMAS.flatMap((schema) => schema.hrefs).sort()).toEqual(served.sort());
	});

	test.each(PUBLISHED_SCHEMAS.flatMap((schema) => schema.hrefs))(
		"%s answers a JSON Schema",
		async (href) => {
			let response = await fetchApp(href);

			expect(response.status).toBe(200);
			expect(response.headers.get("content-type")).toBe("application/schema+json");
			expect(await response.json()).toMatchObject({
				$schema: "https://json-schema.org/draft/2020-12/schema",
			});
		},
	);
});

describe("GET /schemas", () => {
	test("shows each schema with its description, its package and its full URL", async () => {
		let response = await fetchApp("/schemas");
		let page = unwrap(parseDocument(await response.text()));
		let items = page.querySelectorAll("article li");

		expect(response.status).toBe(200);
		expect(items).toHaveLength(PUBLISHED_SCHEMAS.length);

		for (let [index, schema] of PUBLISHED_SCHEMAS.entries()) {
			let item = items[index];
			let links = Array.from(item?.querySelectorAll("a") ?? []);

			expect(findPackage(schema.package), schema.package).not.toBeNull();
			expect(item?.textContent).toContain(schema.name);
			expect(item?.textContent).toContain(schema.description);
			expect(links.map((link) => [link.getAttribute("href"), link.textContent?.trim()])).toEqual([
				[pkgHref.site(schema.package), `@sdxc/${schema.package}`],
				...schema.hrefs.map((href) => [href, absoluteUrl(href)]),
			]);
		}
	});

	test("is in the sitemap and in the footer's package links", async () => {
		let sitemap = await (await fetchApp("/sitemap.xml")).text();
		let home = await (await fetchApp("/mcp")).text();

		expect(sitemap).toContain("<loc>https://sdxc.dev/schemas</loc>");
		expect(sitemap).not.toContain("https://sdxc.dev/schemas/");
		expect(home).toContain('href="/schemas"');
	});
});
