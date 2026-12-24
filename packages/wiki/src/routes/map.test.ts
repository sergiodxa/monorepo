/**
 * Tests for a wiki on a router, from the request to the response, with stand-ins for the article renderer
 * and the theme that keep what they were given.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Middleware, RequestContext } from "@remix-run/fetch-router";

import { csp } from "@remix-run/csp-middleware";
import { createRouter } from "@remix-run/fetch-router";
import { createLogger } from "@sdxc/logger";
import { log } from "@sdxc/logger/middleware";
import { failure, success } from "@sdxc/result";
import { describe, expect, test } from "vitest";

import type { Screen, WikiDocument, WikiOptions } from "../contracts.js";

import { WikiContentError, WikiSourceError, WikiThemeError } from "../errors.js";
import { en, es } from "../localization/index.js";

import type { Renderers } from "./respond.js";

import { memorySource } from "./fixtures/memory-source.js";
import { mapRoutes } from "./map.js";

/** A detail of a failure that no reader may see. */
const SECRET = "table pages is locked";

/** Everything a test reads after a request. */
function setup(
	options: Partial<WikiOptions> = {},
	replaced: Partial<Renderers> = {},
	middleware: Middleware<any>[] = [],
) {
	let screens: Screen[] = [];
	let documents: WikiDocument[] = [];
	let records: Record<string, unknown>[] = [];
	let logger = createLogger({ service: "test", sink: (record) => void records.push(record) });
	let router = createRouter({ middleware: [log(logger), ...middleware] });

	function map(): void {
		mapRoutes(
			router,
			{
				name: "Test Wiki",
				base: "/wiki",
				language: en,
				translations: [es],
				source: memorySource(),
				version: "build-1",
				render(_context: RequestContext, document, init) {
					documents.push(document);
					return new Response(`<h1>${document.title}</h1>`, init);
				},
				...options,
			},
			{
				renderArticle: async (page) =>
					success({
						content: page.body,
						infobox: null,
						see: null,
						navBoxes: null,
						facts: [],
						contents: [],
						description: `About ${page.title}`,
					}),
				renderScreen(screen) {
					screens.push(screen);
					return success(screen.template);
				},
				...replaced,
			},
		);
	}

	function get(path: string, init?: RequestInit): Promise<Response> {
		return router.fetch(`https://game.com${path}`, init);
	}

	return { router, map, get, screens, documents, records };
}

describe("pages", () => {
	test("describes a translated page to the document", async () => {
		let { map, get, documents, screens } = setup({
			theme: { templates: {}, stylesheet: "a{}", settings: {} },
		});
		map();
		let response = await get("/wiki/es/caves");

		expect(response.status).toBe(200);
		expect(documents[0]).toEqual({
			title: "Cuevas",
			description: "About Cuevas",
			language: "es",
			canonical: "/wiki/es/caves",
			alternates: [
				{ language: "en", href: "/wiki/caves" },
				{ language: "es", href: "/wiki/es/caves" },
			],
			index: true,
			stylesheet: "a{}",
			body: "article",
		});
		expect(screens[0]).toMatchObject({
			template: "article",
			name: "Test Wiki",
			home: "/wiki/es",
			languages: [
				{ language: "en", label: "English", href: "/wiki/caves", current: false },
				{ language: "es", label: "Español", href: "/wiki/es/caves", current: true },
			],
		});
	});

	test("names the fallback page as canonical for an untranslated one", async () => {
		let { map, get, documents, screens } = setup();
		map();
		await get("/wiki/es/enemies/skeleton");

		expect(documents[0]).toMatchObject({
			language: "es",
			canonical: "/wiki/enemies/skeleton",
			alternates: [{ language: "en", href: "/wiki/enemies/skeleton" }],
			index: true,
		});
		expect(screens[0]?.languages.map((link) => link.language)).toEqual(["en", "es"]);
	});

	test("links only to translations when the fallback lacks the page", async () => {
		let { map, get, screens } = setup();
		map();
		await get("/wiki/es/mate");

		expect(screens[0]?.languages.map((link) => link.href)).toEqual(["/wiki/es/mate"]);
	});

	test("draws the home page at the wiki's own address", async () => {
		let { map, get, documents, screens } = setup();
		map();
		await get("/wiki/es");

		expect(screens[0]?.template).toBe("home");
		expect(documents[0]?.canonical).toBe("/wiki");
	});
});

describe("missing pages", () => {
	test("answers 404 in the language, linking to where the page exists", async () => {
		let { map, get, documents, screens } = setup();
		map();
		let response = await get("/wiki/mate");
		await get("/wiki/es/nope");

		expect(response.status).toBe(404);
		expect(response.headers.get("Cache-Control")).toBe("public, max-age=60");
		expect(response.headers.has("ETag")).toBe(false);
		expect(screens[0]).toMatchObject({
			template: "not-found",
			available: [{ language: "es", href: "/wiki/es/mate" }],
		});
		expect(documents[0]).toMatchObject({ index: false, alternates: [] });
		expect(documents[1]).toMatchObject({ title: "Página no encontrada", language: "es" });
	});

	test("answers 404 under the tools' prefix", async () => {
		let { map, get } = setup();
		map();

		expect((await get("/wiki/-/search")).status).toBe(404);
	});

	test("answers 404 to a wrongly encoded address", async () => {
		let { map, get } = setup();
		map();

		expect((await get("/wiki/%E0%A4%A")).status).toBe(404);
	});
});

describe("redirects", () => {
	test("keeps the query and is cached briefly", async () => {
		let { map, get } = setup();
		map();
		let alias = await get("/wiki/caverns?from=x");
		let language = await get("/wiki/pt/caves");
		let slash = await get("/wiki/");

		expect([alias.status, alias.headers.get("Location")]).toEqual([308, "/wiki/caves?from=x"]);
		expect([language.status, language.headers.get("Location")]).toEqual([307, "/wiki/caves"]);
		expect([slash.status, slash.headers.get("Location")]).toEqual([308, "/wiki"]);
		expect(language.headers.get("Cache-Control")).toBe("public, max-age=60");
	});
});

describe("caching", () => {
	test("answers 304 to a reader holding this build's page, without rendering", async () => {
		let { map, get, documents } = setup();
		map();
		let first = await get("/wiki/caves");
		let tag = first.headers.get("ETag") ?? "";
		let second = await get("/wiki/caves", { headers: { "If-None-Match": tag } });

		expect(first.headers.get("Cache-Control")).toBe("public, max-age=300");
		expect(second.status).toBe(304);
		expect(second.headers.get("ETag")).toBe(tag);
		expect(documents).toHaveLength(1);
	});

	test("answers a 304 with no policy behind a middleware that sends a nonce", async () => {
		let policy = csp({ policy: ({ nonce }) => ({ scriptSrc: [`'nonce-${nonce}'`] }) });
		let { map, get } = setup(
			{
				render: (_context, document, init) => {
					let headers = new Headers(init.headers);
					headers.set("Content-Type", "text/html; charset=utf-8");
					return new Response(document.title, { ...init, headers });
				},
			},
			{},
			[policy],
		);
		map();
		let first = await get("/wiki/caves");
		let second = await get("/wiki/caves", {
			headers: { "If-None-Match": first.headers.get("ETag") ?? "" },
		});

		expect(first.headers.get("Content-Security-Policy")).toContain("'nonce-");
		expect(second.status).toBe(304);
		expect(second.headers.has("Content-Security-Policy")).toBe(false);
	});

	test("gives another build and another language their own validators", async () => {
		let one = setup();
		let two = setup({ version: "build-2" });
		one.map();
		two.map();
		let tag = (await one.get("/wiki/caves")).headers.get("ETag") ?? "";
		let headers = { "If-None-Match": tag };

		expect((await two.get("/wiki/caves", { headers })).status).toBe(200);
		expect((await one.get("/wiki/es/caves", { headers })).status).toBe(200);
	});

	test.each([undefined, ""])(
		"asks for the page every time with the version %j",
		async (version) => {
			let { map, get } = setup({ version });
			map();
			let response = await get("/wiki/caves");

			expect(response.headers.get("Cache-Control")).toBe("public, no-cache");
			expect(response.headers.has("ETag")).toBe(false);
		},
	);
});

describe("failures", () => {
	let broken = memorySource();
	broken.pages.translations = async () => failure(new WikiSourceError(SECRET));

	test.each<[string, Partial<WikiOptions>, Partial<Renderers>]>([
		["WikiSourceError", { source: broken }, {}],
		["WikiContentError", {}, { renderArticle: async () => failure(new WikiContentError(SECRET)) }],
		["WikiThemeError", {}, { renderScreen: () => failure(new WikiThemeError(SECRET)) }],
	])("answers a %s with an uncached 500 and logs it", async (type, options, renderers) => {
		let { map, get, records } = setup(options, renderers);
		map();
		let response = await get("/wiki/caves");

		expect(response.status).toBe(500);
		expect(response.headers.get("Cache-Control")).toBe("no-store");
		expect(response.headers.has("ETag")).toBe(false);
		expect(await response.text()).toBe("Internal Server Error");
		expect(records[0]).toMatchObject({
			outcome: "error",
			"error.type": type,
			"error.message": SECRET,
		});
	});
});

describe("on the app's router", () => {
	test("answers HEAD with the headers of GET and no body", async () => {
		let { map, get } = setup();
		map();
		let response = await get("/wiki/caves", { method: "HEAD" });

		expect(response.status).toBe(200);
		expect(response.headers.has("ETag")).toBe(true);
		expect(await response.text()).toBe("");
		expect((await get("/wiki/nope", { method: "HEAD" })).status).toBe(404);
	});

	test("refuses to be written to", async () => {
		let { map, get } = setup();
		map();

		expect((await get("/wiki/caves", { method: "POST" })).status).toBe(405);
	});

	test.each(["first", "last"])("leaves the app its routes at / when mapped %s", async (order) => {
		let { router, map, get } = setup({ base: "/" });
		if (order === "first") map();
		router.get("/", () => new Response("app home"));
		router.get("/health", () => new Response("app health"));
		router.map("/caves/map", () => new Response("app map"));
		if (order === "last") map();

		expect(await (await get("/")).text()).toBe("app home");
		expect(await (await get("/health")).text()).toBe("app health");
		expect(await (await get("/caves/map")).text()).toBe("app map");
		expect(await (await get("/caves")).text()).toBe("<h1>Caves</h1>");
		expect(await (await get("/es")).text()).toBe("<h1>Welcome</h1>");
	});

	test("opens the home page at / when the app has none", async () => {
		let { map, get } = setup({ base: "/" });
		map();

		expect(await (await get("/")).text()).toBe("<h1>Welcome</h1>");
	});
});
