/**
 * Tests the `/use-cases/:slug` controller: a real slug from `resources/content/marketing.ts`'s
 * `useCases` record renders that page's content (200) along with its canonical URL and
 * `FAQPage` structured data, and an unknown slug renders the same not-found page the
 * router's `defaultHandler` uses (404).
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { RemixNode } from "remix/component";
import type { Renderer } from "remix/middleware/render";
import type { Middleware } from "remix/router";

import { database } from "@sdxc/database-middleware";
import { renderToString } from "remix/component/server";
import { asyncContext } from "remix/middleware/async-context";
import { Auth } from "remix/middleware/auth";
import { renderWith } from "remix/middleware/render";
import { createRouter } from "remix/router";
import { describe, expect, test } from "vitest";

import i18n from "~/app/http/middleware/i18n";
import models from "~/app/http/middleware/models";
import { createTestDatabase } from "~/app/test/db";
import { testAssets } from "~/app/test/document-assets";
import { useCases } from "~/resources/content/marketing";
import routes from "~/routes/web";

import marketingUseCase from "./marketing-use-case";

/** Renders through `renderToString` — this page renders no `<Frame>`, so no `resolveFrame` is needed. */
function createTestRenderer(): Renderer<RemixNode> {
	return async (node, init) => {
		let html = await renderToString(node);
		let headers = new Headers(init?.headers);
		headers.set("content-type", "text/html; charset=utf-8");
		return new Response(html, { ...init, headers });
	};
}

/** Dispatches a real GET request to `/use-cases/:slug` as an anonymous visitor. */
async function getUseCase(slug: string, language = "en") {
	let { db } = createTestDatabase();

	let router = createRouter({
		middleware: [
			asyncContext(),
			database(db),
			models(),
			(ctx, next) => {
				ctx.set(Auth, { ok: false });
				return next();
			},
			i18n as Middleware,
			testAssets(),
			renderWith(createTestRenderer) as Middleware,
		],
	});
	router.map(routes.marketing.useCase, marketingUseCase);

	let request = new Request(`https://uptime.test${routes.marketing.useCase.href({ slug })}`, {
		headers: { "Accept-Language": language },
	});
	return router.fetch(request);
}

describe("GET /use-cases/:slug", () => {
	test("renders a real use-case page", async () => {
		let slug = Object.keys(useCases)[0];
		if (!slug) throw new Error("expected at least one use-case page");
		let content = useCases[slug]!;

		let response = await getUseCase(slug);

		expect(response.status).toBe(200);
		let body = await response.text();
		expect(body).toContain(`<title>${content.metaTitle}</title>`);
		expect(body).toContain(content.title);
	});

	test("advertises its canonical URL and FAQ structured data", async () => {
		let slug = Object.keys(useCases)[0];
		if (!slug) throw new Error("expected at least one use-case page");
		let content = useCases[slug]!;

		let response = await getUseCase(slug);

		let body = await response.text();
		expect(body).toContain(
			`<link rel="canonical" href="https://uptime.sergiodxa.com/use-cases/${slug}"`,
		);
		if (content.faqs.length > 0) expect(body).toContain('"@type":"FAQPage"');
	});

	test.each(Object.keys(useCases))(
		"draws the code the %s page names, with no backticks",
		async (slug) => {
			let response = await getUseCase(slug);

			expect(await response.text()).not.toContain("`");
		},
	);

	test("renders the not-found page for an unknown slug", async () => {
		let response = await getUseCase("does-not-exist");

		expect(response.status).toBe(404);
		let body = await response.text();
		expect(body).toContain("Page Not Found");
	});

	test("declares the language the not-found page is written in", async () => {
		let response = await getUseCase("does-not-exist", "es");

		expect(await response.text()).toContain('<html lang="es"');
	});
});
