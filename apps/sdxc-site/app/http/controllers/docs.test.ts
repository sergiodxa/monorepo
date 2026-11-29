/**
 * Tests for the `/docs` tree. Every page here is rendered from files in the bundle,
 * so these assertions are what keep a guide whose frontmatter drifted, a package
 * whose README stopped parsing, or a link that stopped being rewritten from reaching
 * a reader as a blank section or a 500.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { parseDocument } from "@sdxc/html/document";
import { unwrap } from "@sdxc/result";
import { describe, expect, test } from "vitest";

import { hasSectionDescription, listGuides, readGuide } from "~/app/services/docs";
import { listPackages } from "~/app/services/packages";
import { fetchApp } from "~/app/test/router";
import routes from "~/routes/web";

/**
 * Every guide's slug, read once so each guide becomes its own test: one test per guide keeps
 * each within the time limit however many guides the site holds, and names the guide that broke.
 */
const GUIDE_SLUGS = (await listGuides()).flatMap((section) =>
	section.guides.map((guide) => guide.slug),
);

/** Pages under `/docs` served by their own route, which a guide may link to like a guide. */
const ROUTED_DOCS_PAGES = [routes.docs.changelog.href()];

/** Rendered guides by slug, so the link checks render each target page once across tests. */
const RENDERED = new Map<string, Promise<{ status: number; body: string }>>();

/** The guide at `slug` as the router answers it, rendered on first use and shared after. */
function renderGuide(slug: string): Promise<{ status: number; body: string }> {
	let rendered = RENDERED.get(slug);
	if (rendered === undefined) {
		rendered = fetchApp(`/docs/${slug}`).then(async (response) => ({
			status: response.status,
			body: await response.text(),
		}));
		RENDERED.set(slug, rendered);
	}
	return rendered;
}

describe("GET /docs", () => {
	test("opens with the first section's guides as the start path", async () => {
		let [first] = await listGuides();
		let body = await (await fetchApp("/docs")).text();
		let block = body.slice(body.indexOf('data-slot="docs-hub-start"'));
		block = block.slice(0, block.indexOf("</section>"));

		expect(first?.guides.length).toBeGreaterThan(0);
		for (let guide of first?.guides ?? []) {
			expect(block).toContain(`href="/docs/${guide.slug}"`);
		}
	});

	test("draws every other section as a card with its own line and guide count", async () => {
		let [, ...rest] = await listGuides();
		let body = await (await fetchApp("/docs")).text();

		expect(rest.length).toBeGreaterThan(0);
		for (let section of rest) {
			expect(hasSectionDescription(section.title)).toBe(true);
			expect(body).toContain(section.title.replaceAll("&", "&amp;"));
			expect(body).toContain(
				`${section.guides.length} ${section.guides.length === 1 ? "guide" : "guides"}`,
			);
		}
	});

	test("lists the package reference with its count, and the changelog", async () => {
		let body = await (await fetchApp("/docs")).text();

		expect(body).toContain(`href="${routes.api.index.href()}"`);
		expect(body).toContain(`${listPackages().length} packages`);
		expect(body).toContain(`href="${routes.docs.changelog.href()}"`);
	});

	test("offers search that opens the site's dialog and works as a link without it", async () => {
		let body = await (await fetchApp("/docs")).text();
		let block = body.slice(body.indexOf('data-slot="docs-hub-search"'));

		expect(block).toMatch(/<a[^>]*href="\/search"[^>]*data-search-trigger/);
	});

	test.each(GUIDE_SLUGS)("guide %s parses and renders", async (slug) => {
		expect((await renderGuide(slug)).status).toBe(200);
	});

	test.each(GUIDE_SLUGS)("guide %s ends with where to go next, linking on", async (slug) => {
		let source = (await readGuide(slug)) ?? "";
		let headings = [...source.matchAll(/^## (.+)$/gm)].map((match) => match[1]);
		let last = source.slice(source.lastIndexOf("\n## "));

		expect(headings.at(-1)).toBe("Where to go next");
		expect(last).toMatch(/\]\(\/(docs|api)\//);
	});

	test.each(GUIDE_SLUGS)(
		"every link in guide %s reaches a guide and a heading on it",
		async (slug) => {
			let body = (await renderGuide(slug)).body;
			let article = body.slice(body.indexOf("<article"), body.indexOf("</article>"));
			let broken: string[] = [];
			for (let [, target = "", fragment] of article.matchAll(
				/href="\/docs\/([^"#?]+)(?:#([^"]+))?"/g,
			)) {
				if (target.endsWith(".md")) continue;
				if (ROUTED_DOCS_PAGES.includes(`/docs/${target}`)) continue;
				if (!GUIDE_SLUGS.includes(target)) broken.push(`/docs/${target}`);
				else if (fragment && !(await renderGuide(target)).body.includes(`id="${fragment}"`)) {
					broken.push(`/docs/${target}#${fragment}`);
				}
			}

			expect(broken).toEqual([]);
		},
	);

	test("every section card leads somewhere that answers", async () => {
		let sections = await listGuides();

		for (let section of sections) {
			let first = section.guides.at(0);
			expect(first).toBeDefined();
			let response = await fetchApp(`/docs/${first?.slug}`);
			expect(response.status).toBe(200);
		}
	});
});

describe("GET /docs/*slug", () => {
	test("renders a guide with its own frontmatter as the page's chrome", async () => {
		let response = await fetchApp("/docs/getting-started/what-these-are");
		let body = await response.text();

		expect(response.status).toBe(200);
		expect(body).toContain("What these are");
		expect(body).toContain("On this page");
	});

	test("counts the collection rather than quoting a written-down number", async () => {
		let body = await (await fetchApp("/docs/getting-started/what-these-are")).text();

		expect(body).not.toContain("$packageCount");
		expect(body).toContain(`${listPackages().length} packages published under one npm scope`);
	});

	test("sends a moved guide and its markdown twin to their new address", async () => {
		let page = await fetchApp("/docs/building-remix-apps/visual-novels");
		let twin = await fetchApp("/docs/building-remix-apps/visual-novels.md");

		expect(page.status).toBe(308);
		expect(page.headers.get("Location")).toBe("/docs/visual-novels/first-novel");
		expect(twin.status).toBe(308);
		expect(twin.headers.get("Location")).toBe("/docs/visual-novels/first-novel.md");
	});

	test("answers 404 for a slug no file owns", async () => {
		expect((await fetchApp("/docs/nothing/here")).status).toBe(404);
	});

	test("turns the 404 into a search pre-filled from the address", async () => {
		let response = await fetchApp("/docs/guides/rate-limits");
		let body = await response.text();

		expect(response.status).toBe(404);
		expect(body).toContain('data-slot="docs-not-found"');
		expect(body).toContain("/docs/guides/rate-limits");
		expect(body).toMatch(/<form[^>]*method="get"[^>]*action="\/search"/);
		expect(body).toMatch(/name="q"[^>]*value="rate limits"|value="rate limits"[^>]*name="q"/);
		expect(body).toContain('<meta name="robots" content="noindex, follow"');
	});

	test("leads the 404's links with the way back, then the start guides", async () => {
		let [first] = await listGuides();
		let body = await (await fetchApp("/docs/guides/rate-limits")).text();
		let links = body.slice(body.indexOf('data-slot="docs-not-found-links"'));

		expect(links.indexOf("Back to")).toBeGreaterThan(-1);
		expect(links.indexOf("Back to")).toBeLessThan(
			links.indexOf(`href="/docs/${first?.guides.at(0)?.slug}"`),
		);
	});

	test("lists what a reader will know under the title, with its code spans set as code", async () => {
		let body = await (await fetchApp("/docs/sdxc/deploy")).text();

		expect(body).toContain("After reading this guide, you will know");
		expect(body).toContain("<code>sdxc deploy</code> builds, migrates and deploys");
	});

	test("draws a note and a warning alert as labelled asides rather than as a quote", async () => {
		let body = await (await fetchApp("/docs/sdxc/deploy")).text();

		expect(body).toMatch(/<aside aria-labelledby="([^"]+)"[\s\S]*?id="\1"[^>]*>[\s\S]*?Note</);
		expect(body).toMatch(/data-kind="warning"[\s\S]*?data-slot="callout-title"[\s\S]*?Warning</);
		expect(body).not.toContain("[!WARNING]");
	});
});

describe("GET /api", () => {
	test("lists every published package", async () => {
		let body = await (await fetchApp("/api")).text();

		for (let entry of listPackages()) expect(body).toContain(entry.name);
	});
});

describe("GET /api/:name", () => {
	test("frames the README with what the manifest knows", async () => {
		let response = await fetchApp("/api/markdown");
		let body = await response.text();

		expect(response.status).toBe(200);
		expect(body).toContain("npm add @sdxc/markdown");
		expect(body).toContain("@sdxc/markdown/remix");
		expect(body).toContain("uptime");
	});

	test("installs a package by its own name with the peers it needs", async () => {
		let body = await (await fetchApp("/api/http")).text();

		expect(body).toContain("npm add @sdxc/http remix");
		expect(body).not.toContain("Through sdxc");
	});

	test("has no package page for a bare sdxc name", async () => {
		let page = await fetchApp("/api/sdxc");
		let index = await (await fetchApp("/api")).text();

		expect(page.status).toBe(404);
		expect(index).not.toContain('href="/api/sdxc"');
	});

	test("rewrites a sibling's npm link to its page here", async () => {
		let body = await (await fetchApp("/api/markdown")).text();

		expect(body).toContain('href="/api/result"');
		expect(body).not.toContain("npmjs.com/package/@sdxc/result");
	});

	test("ends with the guides that link to the package", async () => {
		let body = await (await fetchApp("/api/user-agent")).text();

		expect(body).toContain('href="/docs/building-remix-apps/user-agents"');
		expect(body).toContain(">Where to go next</h2>");
		expect(body).toContain(">Read the visitor's browser and device</a>");
	});

	test("leaves a link outside the collection alone", async () => {
		let body = await (await fetchApp("/api/markdown")).text();

		expect(body).toContain("npmjs.com/package/remix");
	});

	test("answers a catalogue package with its own index rather than its README", async () => {
		let response = await fetchApp("/api/u");
		let body = await response.text();

		expect(response.status).toBe(200);
		expect(body).toContain('href="/api/u/p"');
		expect(body).toContain('href="/api/u/hover"');
	});

	test("answers 404 for a directory that publishes nothing", async () => {
		expect((await fetchApp("/api/blog-engine")).status).toBe(404);
	});

	test("indexes @sdxc/ui's subpaths beside its components", async () => {
		let body = await (await fetchApp("/api/ui")).text();

		expect(body).toContain('href="/api/ui/badge"');
		expect(body).toContain('href="/api/ui/mixins/hotkey"');
		expect(body).toContain('href="/api/ui/behaviors/toaster"');
		expect(body).toContain('href="/api/ui/animations/fade"');
		expect(body).toContain('href="/api/ui/styles/panel-chrome"');
		expect(body).toContain('id="components"');
		expect(body).not.toContain('href="#components"');
		expect(body).not.toContain("Browse ");
		expect(body).not.toContain("Explore components");
		expect(body).not.toContain('id="ui-explore-components"');
		expect(body).toContain('data-slot="ui-component-miniature"');
		expect(body).toContain('data-face-kind="button"');
		expect(body).toContain('data-slot="ui-component-grid"');
		expect(body).toContain('data-slot="ui-export-grid"');
		expect(body).toContain('data-slot="ui-export-miniature"');
		expect(body).toContain('id="animations"');
		expect(body).toContain('id="mixins"');
		expect(body).toContain('href="/api/ui/theming"');
		expect(body).not.toContain('href="/api/ui/theming">Theming</code>');
		expect(body).toContain("A compact pill");
	});
});

describe("GET /api/ui/:subpath/:slug", () => {
	test("renders an export with its signature and what it is used with", async () => {
		let response = await fetchApp("/api/ui/mixins/copy-to-clipboard");
		let body = await response.text();

		expect(response.status).toBe(200);
		expect(body).toContain("@sdxc/ui/mixins");
		expect(body).toContain('id="export-copyevent"');
	});

	test("answers 404 for a subpath or a slug the package does not publish", async () => {
		expect((await fetchApp("/api/ui/widgets/hotkey")).status).toBe(404);
		expect((await fetchApp("/api/ui/mixins/not-a-mixin")).status).toBe(404);
	});
});

describe("sidebars", () => {
	/**
	 * The hrefs the docked sidebar's tree links to, which is the first of the two copies drawn;
	 * the contact link every tree closes with is left out, since it belongs to no tree.
	 */
	function sidebarHrefs(body: string): string[] {
		let rail = body.slice(
			body.indexOf('data-slot="docs-sidebar"'),
			body.indexOf('data-slot="docs-content"'),
		);
		return [...rail.matchAll(/href="([^"]+)"/g)]
			.map((match) => match[1] ?? "")
			.filter((href) => href !== routes.docs.contact.index.href());
	}

	test("closes every tree with the contact form's link", async () => {
		for (let path of ["/docs/getting-started/what-these-are", "/api/result", "/api/ui/theming"]) {
			let body = await (await fetchApp(path)).text();
			let rail = body.slice(
				body.indexOf('data-slot="docs-sidebar"'),
				body.indexOf('data-slot="docs-content"'),
			);
			expect(rail).toContain(`href="${routes.docs.contact.index.href()}"`);
		}
	});

	test("draws the title filter in the first paint, as a form that works without script", async () => {
		let page = unwrap(parseDocument(await (await fetchApp("/docs")).text()));
		let input = page.querySelector('[data-docs-nav] form[method="get"] input[name="filter"]');

		expect(input).not.toBeNull();
		expect(input?.closest("[hidden]")).toBeNull();
	});

	test("draws the tree filtered by the server for a `?filter=` a reader submitted", async () => {
		let page = unwrap(parseDocument(await (await fetchApp("/docs?filter=changelog")).text()));
		let nav = page.querySelector("[data-docs-nav]");
		let shown = Array.from(nav?.querySelectorAll("nav a") ?? [])
			.filter((link) => link.closest("[hidden]") === null)
			.map((link) => link.getAttribute("href"));

		expect(nav?.querySelector('input[name="filter"]')?.getAttribute("value")).toBe("changelog");
		expect(shown).toEqual(["/docs/releases/changelog"]);
		expect(nav?.querySelector("[data-docs-nav-empty]")?.hasAttribute("hidden")).toBe(true);
	});

	test("says nothing matches a server-side filter no title holds", async () => {
		let page = unwrap(parseDocument(await (await fetchApp("/docs?filter=zzzz")).text()));

		expect(
			page.querySelector("[data-docs-nav] [data-docs-nav-empty]")?.hasAttribute("hidden"),
		).toBe(false);
	});

	test("draws only guides beside a guide", async () => {
		let body = await (await fetchApp("/docs/getting-started/what-these-are")).text();
		let hrefs = sidebarHrefs(body);

		expect(hrefs).toContain("/docs/releases/changelog");
		expect(hrefs.some((href) => href.startsWith("/api"))).toBe(false);
	});

	test("draws every package but the catalogues beside a package", async () => {
		let hrefs = sidebarHrefs(await (await fetchApp("/api/result")).text());

		expect(hrefs).toContain("/api/markdown");
		expect(hrefs).not.toContain("/api/u");
		expect(hrefs).not.toContain("/api/ui");
		expect(hrefs.some((href) => href.startsWith("/docs"))).toBe(false);
	});

	test("draws @sdxc/u's own tree beside a utility, and @sdxc/ui's beside a component", async () => {
		let utility = sidebarHrefs(await (await fetchApp("/api/u/p")).text());
		let component = sidebarHrefs(await (await fetchApp("/api/ui/theming")).text());
		let mixin = sidebarHrefs(await (await fetchApp("/api/ui/mixins/hotkey")).text());

		expect(utility.length).toBeGreaterThan(0);
		for (let href of utility) expect(href).toMatch(/^\/api\/u(\/|$)/);

		expect(component.length).toBeGreaterThan(0);
		for (let href of component) expect(href).toMatch(/^\/api\/ui(\/|$)/);
		expect(mixin).toEqual(component);
	});

	test("offers a component's copy command beside its install line, linked to the copy guide", async () => {
		let body = await (await fetchApp("/api/ui/dialog")).text();
		let text = body.replace(/<[^>]+>/g, "");

		expect(text).toContain("npm add @sdxc/ui remix");
		expect(text).toContain("sdxc ui add dialog");
		expect(body).toContain('href="/docs/sdxc/copy-ui-components"');
		expect((await renderGuide("sdxc/copy-ui-components")).status).toBe(200);
	});
});

describe("GET /docs/packages/*path", () => {
	test("sends the old package addresses to the same path under /api", async () => {
		for (let [from, to] of [
			["/docs/packages", "/api"],
			["/docs/packages/result", "/api/result"],
			["/docs/packages/result.md", "/api/result.md"],
			["/docs/packages/u/p", "/api/u/p"],
		]) {
			let response = await fetchApp(from ?? "");
			expect(response.status).toBe(301);
			expect(response.headers.get("Location")).toBe(to);
		}
	});
});

describe("caching", () => {
	test("answers a client whose copy is current with a 304", async () => {
		let first = await fetchApp("/docs");
		let tag = first.headers.get("ETag");

		expect(first.headers.get("Cache-Control")).toContain("public");
		expect(tag).not.toBeNull();

		let second = await fetchApp("/docs", { headers: { "If-None-Match": tag ?? "" } });
		expect(second.status).toBe(304);
	});
});
