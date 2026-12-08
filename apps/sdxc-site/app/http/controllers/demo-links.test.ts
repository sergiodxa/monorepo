/**
 * Tests that the namespace component pages lead readers to every demo landing, demo docs site
 * and demo app, each of which answers, so a demo added as a folder is listed and reachable without editing a page.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import { describe, expect, test } from "vitest";

import { fetchApp } from "~/app/test/router";
import { demoAppHref, listDemoAppSlugs } from "~/resources/views/demo-apps";
import { demoDocsHref, listDemoDocsSites, listDemoDocsSlugs } from "~/resources/views/demo-docs";
import { listDemoSlugs } from "~/resources/views/demos";

describe("demo landing links", () => {
	test("the catalogue holds a SaaS, an app and a book demo", () => {
		expect(listDemoSlugs()).toEqual(expect.arrayContaining(["rooftree", "the-measure", "keel"]));
	});

	test.each(["/pkg/ui/components/landing-section", "/pkg/ui/components/landing-hero"])(
		"%s links every demo, and each one answers",
		async (page) => {
			let body = await (await fetchApp(page)).text();

			for (let slug of listDemoSlugs()) {
				expect(body).toContain(`href="/showcase/${slug}/demo"`);
				expect((await fetchApp(`/showcase/${slug}/demo`)).status).toBe(200);
			}
		},
	);

	test("the catalogue holds a content, component, utilities and API docs demo", async () => {
		expect(listDemoDocsSlugs()).toEqual(
			expect.arrayContaining(["driftwood", "lattice", "parcelo", "tempo"]),
		);
		expect((await listDemoDocsSites()).map((site) => site.kind).sort()).toEqual([
			"API reference",
			"Component docs",
			"Content docs",
			"Utilities docs",
		]);
	});

	test.each(["/pkg/ui/components/docs-layout", "/pkg/ui/components/docs-nav"])(
		"%s links every demo docs site, and each one answers",
		async (page) => {
			let body = await (await fetchApp(page)).text();

			for (let slug of listDemoDocsSlugs()) {
				let href = demoDocsHref(slug)();
				expect(body).toContain(`href="${href}"`);
				expect((await fetchApp(href)).status).toBe(200);
			}
		},
	);

	test.each(["/pkg/ui/components/app-shell", "/pkg/ui/components/split-view"])(
		"%s links every demo app, and each one answers",
		async (page) => {
			let body = await (await fetchApp(page)).text();

			for (let slug of listDemoAppSlugs()) {
				let href = demoAppHref(slug)();
				expect(body).toContain(`href="${href}"`);
				expect((await fetchApp(href)).status).toBe(200);
			}
		},
	);

	test.each([
		"/pkg/ui/guides/app-foundations",
		"/pkg/ui/guides/landing-foundations",
		"/pkg/ui/guides/docs-foundations",
		"/pkg/ui/components/landing-section",
		"/pkg/ui/components/docs-layout",
		"/docs/building-remix-apps/landing-pages",
		"/docs/recipes/documentation-site",
		"/docs/content-and-feeds/reference-docs",
	])("%s links the showcase's demos", async (page) => {
		expect(await (await fetchApp(page)).text()).toContain('href="/showcase?kind=demo"');
	});
});
