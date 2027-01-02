/**
 * Tests for a deprecated package through the real router: no list, search or machine surface
 * offers it, while its own pages answer whoever has their address and name what to use instead.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Markdown } from "@sdxc/markdown";
import { isSuccess } from "@sdxc/result";
import { describe, expect, test } from "vitest";

import { preparePackageReadme, tableOfContents } from "~/app/services/article";
import { findPackage, readPackageReadme } from "~/app/services/packages";
import { searchDocs, searchPackages } from "~/app/services/search";
import { fetchApp } from "~/app/test/router";
import { DEPRECATED_PACKAGES } from "~/resources/content/deprecated";

describe.each(Object.entries(DEPRECATED_PACKAGES))("deprecated %s", (name, deprecation) => {
	test.each(["/", "/docs", "/pkg", "/pkg.md", "/llms.txt", "/search.json", "/sitemap.xml"])(
		"is absent from %s",
		async (path) => {
			let response = await fetchApp(path);

			expect(response.status).toBe(200);
			expect(await response.text()).not.toContain(`/pkg/${name}`);
		},
	);

	test("is absent from the search results", async () => {
		let documents = await searchDocs(name, 50);
		let packages = await searchPackages(name, 50);

		expect(documents.filter((entry) => entry.href.startsWith(`/pkg/${name}`))).toEqual([]);
		expect(packages.map((entry) => entry.directory)).not.toContain(name);
	});

	test.each(["", ".md", "/api", "/api.md", "/guides"])(
		"still answers its own address with %j",
		async (suffix) => {
			expect((await fetchApp(`/pkg/${name}${suffix}`)).status).toBe(200);
		},
	);

	test("names the replacement in its hero and leaves the install command out", async () => {
		let body = await (await fetchApp(`/pkg/${name}`)).text();
		let hero = /<header data-package-hero[\s\S]*?<\/header>/.exec(body)?.[0] ?? "";

		expect(hero).toContain("Deprecated");
		expect(hero).toContain(deprecation.reason);
		expect(hero).toContain(`href="#${deprecation.migration.id}"`);
		expect(hero).not.toContain(`add @sdxc/${name}`);
	});

	test("points its migration link at a heading its README has", async () => {
		expect(findPackage(name)).not.toBeNull();
		let parsed = Markdown.parse((await readPackageReadme(name)) ?? "");
		if (!isSuccess(parsed)) throw parsed.error;
		let prepared = preparePackageReadme(parsed.data.document, name);
		if (!isSuccess(prepared)) throw prepared.error;

		expect(tableOfContents(prepared.data.overview).map((anchor) => anchor.id)).toContain(
			deprecation.migration.id,
		);
	});
});
