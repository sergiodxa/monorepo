/**
 * Tests the `/for/:slug` controller: a real slug from `resources/content/marketing.ts`'s
 * `audiences` record renders that page's content (200) along with its canonical URL and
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
import {
	BASE_PRICE_USD,
	formatPings,
	formatUsd,
	FREE_TRIAL_DAYS,
	INCLUDED_PINGS,
} from "~/config/pricing";
import { audiences } from "~/resources/content/marketing";
import routes from "~/routes/web";

import marketingAudience from "./marketing-audience";

/** Renders through `renderToString` — this page renders no `<Frame>`, so no `resolveFrame` is needed. */
function createTestRenderer(): Renderer<RemixNode> {
	return async (node, init) => {
		let html = await renderToString(node);
		let headers = new Headers(init?.headers);
		headers.set("content-type", "text/html; charset=utf-8");
		return new Response(html, { ...init, headers });
	};
}

/** Dispatches a real GET request to `/for/:slug` as an anonymous visitor. */
async function getAudience(slug: string, language = "en") {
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
	router.map(routes.marketing.audience, marketingAudience);

	let request = new Request(`https://uptime.test${routes.marketing.audience.href({ slug })}`, {
		headers: { "Accept-Language": language },
	});
	return router.fetch(request);
}

describe("GET /for/:slug", () => {
	test("renders a real audience page", async () => {
		let slug = Object.keys(audiences)[0];
		if (!slug) throw new Error("expected at least one audience page");
		let content = audiences[slug]!;

		let response = await getAudience(slug);

		expect(response.status).toBe(200);
		let body = await response.text();
		expect(body).toContain(`<title>${content.metaTitle}</title>`);
		expect(body).toContain(content.title);
	});

	/** Canonical points at the production origin, independent of the host that served the response. */
	test("advertises its canonical URL and FAQ structured data", async () => {
		let slug = Object.keys(audiences)[0];
		if (!slug) throw new Error("expected at least one audience page");
		let content = audiences[slug]!;

		let response = await getAudience(slug);

		let body = await response.text();
		expect(body).toContain(`<link rel="canonical" href="https://uptime.sergiodxa.com/for/${slug}"`);
		if (content.faqs.length > 0) expect(body).toContain('"@type":"FAQPage"');
	});

	/**
	 * `/for/agencies` is the page personalized outreach links point at, so its
	 * content is pinned rather than sampled: the positioning, the free offer, the
	 * two "unlimited" facts, and a way to start — all without clicking further.
	 */
	test("the agency page carries its positioning, the free offer, and a CTA", async () => {
		let response = await getAudience("agencies");
		let body = await response.text();

		expect(response.status).toBe(200);

		expect(body).toContain("before they call you");

		expect(body).toContain("Unlimited");
		expect(body).toContain(formatUsd(BASE_PRICE_USD));
		expect(body).toContain(formatPings(INCLUDED_PINGS));

		expect(body).toContain(`${FREE_TRIAL_DAYS} days`);

		expect(body).toContain(`href="${routes.trial.check.index.href()}"`);
	});

	test.each(Object.keys(audiences))(
		"draws the code the %s page names, with no backticks",
		async (slug) => {
			let response = await getAudience(slug);

			expect(await response.text()).not.toContain("`");
		},
	);

	test("renders the not-found page for an unknown slug", async () => {
		let response = await getAudience("does-not-exist");

		expect(response.status).toBe(404);
		let body = await response.text();
		expect(body).toContain("Page Not Found");
	});

	test("declares the language the not-found page is written in", async () => {
		let response = await getAudience("does-not-exist", "es");

		expect(await response.text()).toContain('<html lang="es"');
	});
});
