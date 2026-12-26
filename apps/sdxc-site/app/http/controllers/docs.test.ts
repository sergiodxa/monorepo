/**
 * Tests for the guides under `/docs` and every package's site under `/pkg`. Every page is
 * rendered from files in the bundle, so these assertions keep a guide whose frontmatter
 * drifted, a README that stopped parsing, or a link that stopped being rewritten from reaching
 * a reader as a blank section or a 500.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { parseDocument } from "@sdxc/html/document";
import { unwrap } from "@sdxc/result";
import { describe, expect, test } from "vitest";

import {
	guideHref,
	hasSectionDescription,
	listEveryGuide,
	listGuides,
	readGuide,
	sectionGuides,
} from "~/app/services/docs";
import { listGeneratedGuides } from "~/app/services/generated-guides";
import { listPackages } from "~/app/services/packages";
import { fetchApp } from "~/app/test/router";
import routes from "~/routes/web";

/**
 * Every guide, `/docs` and package sites alike, read once so each becomes its own test: one test
 * per guide keeps each within the time limit however many there are, and names the one that broke.
 */
const GUIDES = await listEveryGuide();

/** Every guide's address, which is what a link to it names. */
const GUIDE_HREFS = GUIDES.map((guide) => guideHref(guide));

/**
 * Pages served by their own route, which a guide may link to like a guide: the changelog, and
 * the guides `@sdxc/ui`'s site draws from its theme contract rather than from a file.
 */
const ROUTED_DOCS_PAGES = [
	routes.docs.changelog.href(),
	...listGeneratedGuides("ui").map((guide) => guideHref({ site: "ui", slug: guide.slug })),
];

/** Rendered guides by address, so the link checks render each target page once across tests. */
const RENDERED = new Map<string, Promise<{ status: number; body: string }>>();

/** The guide at `href` as the router answers it, rendered on first use and shared after. */
function renderGuide(href: string): Promise<{ status: number; body: string }> {
	let rendered = RENDERED.get(href);
	if (rendered === undefined) {
		rendered = fetchApp(href).then(async (response) => ({
			status: response.status,
			body: await response.text(),
		}));
		RENDERED.set(href, rendered);
	}
	return rendered;
}

describe("GET /docs", () => {
	test("opens with the first section's guides as the start path", async () => {
		let [first] = await listGuides(null);
		let body = await (await fetchApp("/docs")).text();
		let block = body.slice(body.indexOf('data-slot="docs-hub-start"'));
		block = block.slice(0, block.indexOf("</section>"));

		expect(first?.guides.length).toBeGreaterThan(0);
		for (let guide of first?.guides ?? []) {
			expect(block).toContain(`href="/docs/${guide.slug}"`);
		}
	});

	test("draws every other section as a card with its own line and guide count", async () => {
		let [, ...rest] = await listGuides(null);
		let body = await (await fetchApp("/docs")).text();

		expect(rest.length).toBeGreaterThan(0);
		for (let section of rest) {
			let count = sectionGuides(section).length;
			expect(hasSectionDescription(section.title)).toBe(true);
			expect(body).toContain(section.title.replaceAll("&", "&amp;"));
			expect(body).toContain(`${count} ${count === 1 ? "guide" : "guides"}`);
		}
	});

	test("links the Discord community from the docs footer", async () => {
		let body = await (await fetchApp("/docs")).text();

		expect(body).toContain('href="https://discord.gg/P4j4kzpfE4"');
		expect(body).toContain(">Community<");
	});

	test("lists the package reference with its count, and the changelog", async () => {
		let body = await (await fetchApp("/docs")).text();

		expect(body).toContain(`href="${routes.pkg.index.href()}"`);
		expect(body).toContain(`${listPackages().length} packages`);
		expect(body).toContain(`href="${routes.docs.changelog.href()}"`);
	});

	test("offers search that opens the site's dialog and works as a link without it", async () => {
		let body = await (await fetchApp("/docs")).text();
		let block = body.slice(body.indexOf('data-slot="docs-hub-search"'));

		expect(block).toMatch(/<a[^>]*href="\/search"[^>]*data-search-trigger/);
	});

	test.each(GUIDE_HREFS)("guide %s parses and renders", async (href) => {
		expect((await renderGuide(href)).status).toBe(200);
	});

	test.each(GUIDES.map((guide) => [guideHref(guide), guide] as const))(
		"guide %s ends with where to go next, linking on",
		async (_href, guide) => {
			let source = (await readGuide(guide.site, guide.slug)) ?? "";
			let headings = [...source.matchAll(/^## (.+)$/gm)].map((match) => match[1]);
			let last = source.slice(source.lastIndexOf("\n## "));

			expect(headings.at(-1)).toBe("Where to go next");
			expect(last).toMatch(/\]\(\/(docs|pkg)\//);
		},
	);

	test.each(GUIDE_HREFS)(
		"every link in guide %s reaches a guide and a heading on it, never through a redirect",
		async (href) => {
			let body = (await renderGuide(href)).body;
			let article = body.slice(body.indexOf("<article"), body.indexOf("</article>"));
			let broken: string[] = [];
			for (let [, target = "", fragment] of article.matchAll(
				/href="(\/(?:docs|pkg\/[^/"#?]+\/guides)\/[^"#?]+)(?:#([^"]+))?"/g,
			)) {
				if (target.endsWith(".md")) continue;
				if (ROUTED_DOCS_PAGES.includes(target)) continue;
				if (!GUIDE_HREFS.includes(target)) broken.push(target);
				else if (fragment && !(await renderGuide(target)).body.includes(`id="${fragment}"`)) {
					broken.push(`${target}#${fragment}`);
				}
			}
			for (let [, legacy] of article.matchAll(/href="(\/api(?:[/#"]|$)[^"]*)"/g)) {
				broken.push(legacy ?? "");
			}

			expect(broken).toEqual([]);
		},
	);

	test("every section card leads somewhere that answers", async () => {
		let sections = await listGuides(null);

		for (let section of sections) {
			let first = sectionGuides(section).at(0);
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
		let page = await fetchApp("/docs/building-remix-apps/visual-novels?ref=feed");
		let twin = await fetchApp("/docs/building-remix-apps/visual-novels.md");

		expect(page.status).toBe(308);
		expect(page.headers.get("Location")).toBe("/pkg/novel/guides/first-novel?ref=feed");
		expect(twin.status).toBe(308);
		expect(twin.headers.get("Location")).toBe("/pkg/novel/guides/first-novel.md");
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
		let [first] = await listGuides(null);
		let body = await (await fetchApp("/docs/guides/rate-limits")).text();
		let links = body.slice(body.indexOf('data-slot="docs-not-found-links"'));

		expect(links.indexOf("Back to")).toBeGreaterThan(-1);
		expect(links.indexOf("Back to")).toBeLessThan(
			links.indexOf(`href="/docs/${first?.guides.at(0)?.slug}"`),
		);
	});

	test("lists what a reader will know under the title, with its code spans set as code", async () => {
		let body = await (await fetchApp("/pkg/kit/guides/deploy")).text();

		expect(body).toContain("After reading this guide, you will know");
		expect(body).toContain("<code>sdxc deploy</code> builds, migrates and deploys");
	});

	test("draws a note and a warning alert as labelled asides rather than as a quote", async () => {
		let body = await (await fetchApp("/pkg/kit/guides/deploy")).text();

		expect(body).toMatch(/<aside aria-labelledby="([^"]+)"[\s\S]*?id="\1"[^>]*>[\s\S]*?Note</);
		expect(body).toMatch(/data-kind="warning"[\s\S]*?data-slot="callout-title"[\s\S]*?Warning</);
		expect(body).not.toContain("[!WARNING]");
	});
});

describe("GET /pkg", () => {
	test("lists every published package", async () => {
		let body = await (await fetchApp("/pkg")).text();

		for (let entry of listPackages()) expect(body).toContain(entry.name);
	});
});

describe("GET /pkg/:name", () => {
	test("frames the README with what the manifest knows", async () => {
		let response = await fetchApp("/pkg/markdown");
		let body = await response.text();

		expect(response.status).toBe(200);
		expect(body).toContain("npm add @sdxc/markdown");
		expect(body).toContain("@sdxc/markdown/remix");
		expect(body).toContain("uptime");
	});

	test("installs a package by its own name with the peers it needs", async () => {
		let body = await (await fetchApp("/pkg/http")).text();

		expect(body).toContain("npm add @sdxc/http @remix-run/fetch-router @remix-run/headers");
		expect(body).not.toContain("Through sdxc");
	});

	test("has no package page for a bare sdxc name", async () => {
		let page = await fetchApp("/pkg/sdxc");
		let index = await (await fetchApp("/pkg")).text();

		expect(page.status).toBe(404);
		expect(index).not.toContain('href="/pkg/sdxc"');
	});

	test("rewrites a sibling's npm link to its page here", async () => {
		let body = await (await fetchApp("/pkg/markdown")).text();

		expect(body).toContain('href="/pkg/result"');
		expect(body).not.toContain("npmjs.com/package/@sdxc/result");
	});

	test("lists the cross-package guides that use the package after its own", async () => {
		let body = await (await fetchApp("/pkg/user-agent/guides")).text();

		expect(body).toContain('id="guides-that-use"');
		expect(body).toContain("Guides that use @sdxc/user-agent");
		expect(body).toContain('href="/docs/building-remix-apps/user-agents"');
	});

	test("opens on a hero that leads to the first guide and the API", async () => {
		let body = await (await fetchApp("/pkg/desktop")).text();

		expect(body).toContain('href="/pkg/desktop/guides/first-app"');
		expect(body).toContain('href="/pkg/desktop/api"');
		expect(body).toContain('id="inside"');
		expect(body).toContain("Your Remix router becomes a Mac app.");
	});

	test("draws the README's overview on the entry page and its API section on its own", async () => {
		let entry = await (await fetchApp("/pkg/result")).text();
		let api = await fetchApp("/pkg/result/api");
		let apiBody = await api.text();

		expect(entry).toContain('id="usage"');
		expect(entry).not.toContain('id="api"');
		expect(api.status).toBe(200);
		expect(apiBody).toContain("success&lt;T&gt;(data: T)");
		expect(apiBody).not.toContain('id="usage"');
	});

	test("leaves a link outside the collection alone", async () => {
		let body = await (await fetchApp("/pkg/markdown")).text();

		expect(body).toContain("npmjs.com/package/remix");
	});

	test("lists a catalogue's pages on the catalogue's own list", async () => {
		let response = await fetchApp("/pkg/u/utilities");
		let body = await response.text();

		expect(response.status).toBe(200);
		expect(body).toContain('href="/pkg/u/utilities/p"');
		expect(body).toContain('href="/pkg/u/utilities/hover"');
	});

	test("answers 404 for a directory that publishes nothing", async () => {
		expect((await fetchApp("/pkg/blog-engine")).status).toBe(404);
	});

	test("lists @sdxc/ui's components and each subpath's exports on their own lists", async () => {
		let components = await (await fetchApp("/pkg/ui/components")).text();
		let mixins = await (await fetchApp("/pkg/ui/mixins")).text();
		let entry = await (await fetchApp("/pkg/ui")).text();

		expect(components).toContain('href="/pkg/ui/components/badge"');
		expect(components).toContain('data-slot="ui-component-grid"');
		expect(components).toContain('data-slot="ui-component-miniature"');
		expect(components).toContain('data-face-kind="button"');
		expect(components).toContain("A compact pill");
		expect(mixins).toContain('href="/pkg/ui/mixins/hotkey"');
		expect(mixins).toContain('data-slot="ui-export-grid"');
		expect(mixins).toContain('data-slot="ui-export-miniature"');
		for (let kind of ["components", "mixins", "behaviors", "animations", "styles"]) {
			expect(entry).toContain(`href="/pkg/ui/${kind}"`);
		}
		expect(entry).toContain('href="/pkg/ui/guides/theming"');
	});

	test("answers 404 for a kind the package's site has no list for", async () => {
		expect((await fetchApp("/pkg/result/utilities")).status).toBe(404);
		expect((await fetchApp("/pkg/u/components")).status).toBe(404);
		expect((await fetchApp("/pkg/result/api/anything")).status).toBe(404);
	});
});

describe("GET /pkg/ui/:subpath/:slug", () => {
	test("renders an export with its signature and what it is used with", async () => {
		let response = await fetchApp("/pkg/ui/mixins/copy-to-clipboard");
		let body = await response.text();

		expect(response.status).toBe(200);
		expect(body).toContain("@sdxc/ui/mixins");
		expect(body).toContain('id="export-copyevent"');
	});

	test("answers 404 for a subpath or a slug the package does not publish", async () => {
		expect((await fetchApp("/pkg/ui/widgets/hotkey")).status).toBe(404);
		expect((await fetchApp("/pkg/ui/mixins/not-a-mixin")).status).toBe(404);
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
		for (let path of [
			"/docs/getting-started/what-these-are",
			"/pkg/result",
			"/pkg/ui/guides/theming",
		]) {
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
		expect(hrefs.some((href) => href.startsWith("/pkg"))).toBe(false);
	});

	test("draws a package's own site beside its pages", async () => {
		for (let path of ["/pkg/result", "/pkg/result/api", "/pkg/result/guides"]) {
			let hrefs = sidebarHrefs(await (await fetchApp(path)).text());

			expect(hrefs).toContain("/pkg/result/api");
			for (let href of hrefs) expect(href).toMatch(/^\/pkg\/result(\/|$)/);
		}
	});

	test("draws every package beside the package index", async () => {
		let hrefs = sidebarHrefs(await (await fetchApp("/pkg")).text());

		expect(hrefs).toContain("/pkg/markdown");
		expect(hrefs).toContain("/pkg/ui");
		expect(hrefs.some((href) => href.startsWith("/docs"))).toBe(false);
	});

	test("draws @sdxc/u's own tree beside a utility, and @sdxc/ui's beside a component", async () => {
		let utility = sidebarHrefs(await (await fetchApp("/pkg/u/utilities/p")).text());
		let component = sidebarHrefs(await (await fetchApp("/pkg/ui/guides/theming")).text());
		let mixin = sidebarHrefs(await (await fetchApp("/pkg/ui/mixins/hotkey")).text());

		expect(utility.length).toBeGreaterThan(0);
		for (let href of utility) expect(href).toMatch(/^\/pkg\/u(\/|$)/);

		expect(component.length).toBeGreaterThan(0);
		for (let href of component) expect(href).toMatch(/^\/pkg\/ui(\/|$)/);
		expect(mixin).toEqual(component);
	});

	test("offers a component's copy command beside its install line, linked to the copy guide", async () => {
		let body = await (await fetchApp("/pkg/ui/components/dialog")).text();
		let text = body.replace(/<[^>]+>/g, "");

		expect(text).toContain("npm add @sdxc/ui remix");
		expect(text).toContain("sdxc ui add dialog");
		expect(body).toContain('href="/pkg/kit/guides/copy-ui-components"');
		expect((await renderGuide("/pkg/kit/guides/copy-ui-components")).status).toBe(200);
	});
});

describe("GET /docs/packages/*path", () => {
	test("sends the old package addresses to their page under /pkg in one hop", async () => {
		for (let [from, to] of [
			["/docs/packages", "/pkg"],
			["/docs/packages/result", "/pkg/result"],
			["/docs/packages/result.md", "/pkg/result.md"],
			["/docs/packages/u/p", "/pkg/u/utilities/p"],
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
