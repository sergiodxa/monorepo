/**
 * Tests for the fragments a guide's `frame` tag loads. A guide's region is only as live
 * as the route behind it, so these assertions keep a preview that stopped resolving, or
 * a page that stopped resolving its frames, from reaching a reader as a blank region.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { existsSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, test } from "vitest";

import { readComponent } from "~/app/services/components";
import { fetchApp, ORIGIN } from "~/app/test/router";
import { guideDemoKeys } from "~/resources/components/guide-demo-registry.server";
import {
	exampleComponents,
	findPreview,
	listExamples,
	previewSlugs,
} from "~/resources/components/preview-registry.server";

describe("GET /frames/previews/:component", () => {
	test("answers with the component's live preview as a fragment", async () => {
		let response = await fetchApp("/frames/previews/color-picker");
		let body = await response.text();

		expect(response.status).toBe(200);
		expect(response.headers.get("content-type")).toMatch(/^text\/html/);
		expect(body).not.toContain("<html");
		expect(body).toContain(`aria-label="Open the color picker"`);
	});

	/**
	 * Rebuilding the body from a string, as the bundle cache does, lets the Workers runtime
	 * hand it back in 4 KB reads, and a page inlines only the first read of a blocking frame,
	 * which left the reference page's preview as a stylesheet with its markup after the page.
	 */
	test("streams the renderer's body rather than a rebuilt one", async () => {
		let response = await fetchApp("/frames/previews/color-picker");

		expect(response.headers.get("etag")).toBeNull();
		expect(response.headers.get("cache-control")).toBeNull();
	});

	test("draws the preview alone, without its source toggle, when opened as a page", async () => {
		let response = await fetchApp("/frames/previews/faq-band", {
			headers: { "Sec-Fetch-Dest": "document" },
		});
		let body = await response.text();

		expect(body).toContain("data-frame-root");
		expect(body).not.toContain("View code");
		expect(body).not.toContain('data-slot="viewport-demo"');
	});

	test("answers a slug with no preview with a 404 fragment naming it", async () => {
		let response = await fetchApp("/frames/previews/not-a-component");

		expect(response.status).toBe(404);
		expect(await response.text()).toContain("No preview for “not-a-component”.");
	});
});

describe("a guide holding a frame", () => {
	test("streams the fallback, then the region the frame's route renders", async () => {
		let body = await (await fetchApp("/pkg/markdown/guides/frames")).text();
		let fallback = body.indexOf("Loading the color picker…");
		let region = body.indexOf(`aria-label="Open the color picker"`);

		expect(fallback).toBeGreaterThan(-1);
		expect(region).toBeGreaterThan(fallback);
	});
});

describe("GET /frames/previews/:component/:example", () => {
	test("answers with the example as a fragment", async () => {
		let response = await fetchApp("/frames/previews/dialog/animated");
		let body = await response.text();

		expect(response.status).toBe(200);
		expect(body).not.toContain("<html");
		expect(body).toContain("Welcome to Acme");
	});

	test("answers an example the component lacks with a 404 fragment naming it", async () => {
		let response = await fetchApp("/frames/previews/dialog/not-an-example");

		expect(response.status).toBe(404);
		expect(await response.text()).toContain("No preview for “dialog/not-an-example”.");
	});
});

describe("GET /frames/guides/:guide/:demo", () => {
	test("answers with the demo's stage alone, since the guide prints its source", async () => {
		let response = await fetchApp("/frames/guides/landing-pages/faq");
		let body = await response.text();

		expect(response.status).toBe(200);
		expect(body).not.toContain("<html");
		expect(body).toContain('data-slot="viewport-demo"');
		expect(body).not.toContain("View code");
	});

	test("draws the café novel's player, which starts the play once it hydrates", async () => {
		let response = await fetchApp("/frames/guides/first-novel/cafe");
		let body = await response.text();

		expect(response.status).toBe(200);
		expect(body).toContain("data-novel-player");
		expect(body).toContain("data-novel-stage");
	});

	test("draws the demo itself in the page its stage frames", async () => {
		let response = await fetchApp("/frames/guides/landing-pages/faq", {
			headers: { "Sec-Fetch-Dest": "iframe" },
		});

		expect(await response.text()).toContain("How often do checks run?");
	});

	test("draws a page-wide demo on a stage that switches between desktop and phone", async () => {
		let body = await (await fetchApp("/frames/guides/landing-pages/landing")).text();

		expect(body).toContain('data-slot="viewport-demo"');
		expect(body).toMatch(/value="desktop"[^>]*checked|checked[^>]*value="desktop"/);
		expect(body).toContain('value="phone"');
	});

	test("frames the demo through its own URL, so it lays out against the stage's viewport", async () => {
		let body = await (await fetchApp("/frames/guides/landing-pages/landing")).text();

		expect(body).toMatch(/<iframe[^>]*src="\/frames\/guides\/landing-pages\/landing"/);
	});

	test.each(["document", "iframe"])(
		"draws the demo alone when the URL is loaded as a %s",
		async (destination) => {
			let response = await fetchApp("/frames/guides/landing-pages/landing", {
				headers: { "Sec-Fetch-Dest": destination },
			});
			let body = await response.text();

			expect(response.status).toBe(200);
			expect(body).toContain("<html");
			expect(body).toContain("data-frame-root");
			expect(body).toContain('content="noindex, follow"');
			expect(body).not.toContain('data-slot="viewport-demo"');
			expect(body).not.toContain("data-not-typeset");
			expect(body).not.toContain("<footer");
		},
	);

	test("answers a demo the guide lacks with a 404 fragment naming it", async () => {
		let response = await fetchApp("/frames/guides/landing-pages/not-a-demo");

		expect(response.status).toBe(404);
		expect(await response.text()).toContain("No demo “not-a-demo” for the “landing-pages” guide.");
	});

	test("every frame the landing guide writes names a demo that answers", async () => {
		let { readFile } = await import("node:fs/promises");
		let guide = await readFile(
			new URL("../../../resources/docs/building-remix-apps/landing-pages.md", import.meta.url),
			"utf8",
		);
		let sources = [...guide.matchAll(/<frame src="([^"]+)"/g)].map((match) => match[1] ?? "");

		expect(sources.length).toBeGreaterThan(0);
		for (let src of sources) expect((await fetchApp(src)).status, src).toBe(200);
	});
});

describe("live examples", () => {
	/**
	 * A component page shows either every documented example live or every one as source,
	 * so a component with live examples covers each example its reference documents beyond
	 * the one the opening preview already shows.
	 */
	test.each(exampleComponents())("%s covers every documented example", async (component) => {
		let reference = await readComponent(component);
		expect(reference).not.toBeNull();

		let documented = (reference?.examples.length ?? 0) - (findPreview(component) ? 1 : 0);
		expect(listExamples(component).length).toBeGreaterThanOrEqual(documented);
	});

	test.each(exampleComponents())(
		"%s renders its examples inline on its page",
		async (component) => {
			let body = await (await fetchApp(`/pkg/ui/components/${component}`)).text();

			for (let example of listExamples(component)) {
				expect(body).toContain(`>${example.title}</h3>`);
				let fragment = await (
					await fetchApp(`/frames/previews/${component}/${example.slug}`)
				).text();
				expect(fragment.length).toBeGreaterThan(0);
			}
			expect(body).not.toContain("<template");
		},
	);
});

/**
 * Every fragment a page frames: each component's opening preview, each live example, and
 * each demo a guide frames.
 */
function previewSources(): string[] {
	return [
		...guideDemoKeys().map((key) => `/frames/guides/${key}`),
		...previewSlugs().map((component) => `/frames/previews/${component}`),
		...exampleComponents().flatMap((component) =>
			listExamples(component).map((example) => `/frames/previews/${component}/${example.slug}`),
		),
	];
}

/**
 * The places a fragment's links and forms send a reader, outside the code block it shows. A
 * `POST` form with no `action` submits to the page holding it, so it is reported as unreachable.
 */
function destinations(html: string): { method: string; url: string }[] {
	let markup = html.replace(/<pre[\s\S]*?<\/pre>/g, "");
	let found = [
		...[...markup.matchAll(/<a\b[^>]*\shref="([^"]*)"/g)].map((match) => ({
			method: "GET",
			url: match[1] ?? "",
		})),
		...[...markup.matchAll(/\s(?:action|formaction)="([^"]*)"/g)].map((match) => ({
			method: "POST",
			url: match[1] ?? "",
		})),
	].map((found) => ({ ...found, url: found.url.replaceAll("&amp;", "&") }));
	for (let form of markup.matchAll(/<form\b[^>]*>/g)) {
		if (/method="post"/i.test(form[0]) && !/\saction="/.test(form[0])) {
			found.push({ method: "POST", url: "(the page holding the form)" });
		}
	}
	return found;
}

/**
 * Whether `pathname` names a file in the app's `public` folder, which the Worker's asset binding
 * serves before the router sees the request, so a link to it answers in production.
 */
function isPublicFile(pathname: string): boolean {
	let file = join(import.meta.dirname, "../../../public", decodeURIComponent(pathname));
	return file.startsWith(join(import.meta.dirname, "../../../public/")) && existsSync(file);
}

describe("live example destinations", () => {
	/**
	 * A reader pressing a link or submitting a form inside an example stays on the site: each
	 * one leads to a page that answers, an in-page fragment, or an `/examples/` address that
	 * returns them to where they were.
	 */
	test("every link and form inside a preview leads somewhere that answers", async () => {
		let broken: string[] = [];

		for (let src of previewSources()) {
			let html = await (await fetchApp(src)).text();

			for (let { method, url } of destinations(html)) {
				if (/^(#|data:|https?:|mailto:|tel:)/.test(url)) continue;
				let component = src.split("/")[3] ?? "";
				let target = new URL(url, `${ORIGIN}/pkg/ui/components/${component}`);
				if (method === "GET" && target.origin === ORIGIN && isPublicFile(target.pathname)) continue;
				let response =
					target.origin === ORIGIN
						? await fetchApp(`${target.pathname}${target.search}`, { method, redirect: "manual" })
						: undefined;
				if (response === undefined || response.status >= 400) {
					broken.push(`${src}: ${method} ${url} → ${response?.status ?? "unreachable"}`);
				}
			}
		}

		expect(broken).toEqual([]);
	}, 120_000);
});

describe("/examples/*path", () => {
	test("returns a reader to the page they pressed a link on", async () => {
		let response = await fetchApp("/examples/settings/billing", {
			headers: { referer: `${ORIGIN}/pkg/ui/components/nav-link#examples` },
			redirect: "manual",
		});

		expect(response.status).toBe(303);
		expect(response.headers.get("location")).toBe("/pkg/ui/components/nav-link#examples");
	});

	test("returns a reader to the page they submitted a form from", async () => {
		let response = await fetchApp("/examples/workspaces", {
			method: "POST",
			headers: { referer: `${ORIGIN}/pkg/markdown/guides/frames` },
			redirect: "manual",
		});

		expect(response.status).toBe(303);
		expect(response.headers.get("location")).toBe("/pkg/markdown/guides/frames");
	});

	/**
	 * A runtime navigation commits the `/examples/` address before it fetches it, so its
	 * `Referer` is that address; answering with it would redirect the request to itself.
	 */
	test("never sends a reader back to an example address", async () => {
		let response = await fetchApp("/examples/dashboard", {
			headers: { referer: `${ORIGIN}/examples/dashboard` },
			redirect: "manual",
		});

		expect(response.headers.get("location")).toBe("/pkg/ui");
	});

	test("sends a request from another site to the component reference instead", async () => {
		let response = await fetchApp("/examples/settings", {
			headers: { referer: "https://elsewhere.com/page" },
			redirect: "manual",
		});

		expect(response.headers.get("location")).toBe("/pkg/ui");
	});
});

describe("GET /frames/u/:utility/:example", () => {
	test("draws the example above the code its page prints", async () => {
		let response = await fetchApp("/frames/u/p/basic");
		let body = await response.text();

		expect(response.status).toBe(200);
		expect(body).not.toContain("<html");
		expect(body).toContain(">p(8)</div>");
	});

	test("answers an unknown example with a 404 fragment naming it", async () => {
		let response = await fetchApp("/frames/u/p/nothing");

		expect(response.status).toBe(404);
		expect(await response.text()).toContain("No example “nothing” for “p”.");
	});
});
