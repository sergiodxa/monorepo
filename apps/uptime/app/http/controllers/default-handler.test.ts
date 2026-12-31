/**
 * Tests the fetch-router's default (catch-all 404) handler: any request that matches
 * no route renders the shared not-found page with a 404 status.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { RemixNode } from "remix/component";
import type { Renderer } from "remix/middleware/render";
import type { Middleware } from "remix/router";

import { renderToString } from "remix/component/server";
import { asyncContext } from "remix/middleware/async-context";
import { Auth } from "remix/middleware/auth";
import { renderWith } from "remix/middleware/render";
import { createRouter } from "remix/router";
import { describe, expect, test } from "vitest";

import i18n from "~/app/http/middleware/i18n";
import { testAssets } from "~/app/test/document-assets";

import defaultHandler from "./default-handler";

/** Sets the `Auth` context state directly, standing in for the real session-backed `auth` middleware. `i18n`'s language detection reads the signed-in viewer to look up their saved language preference. */
function seedAuth(): Middleware {
	return (ctx, next) => {
		ctx.set(Auth, { ok: false });
		return next();
	};
}

/** Renders through `renderToString` — this page renders no `<Frame>`, so no `resolveFrame` is needed. */
function createTestRenderer(): Renderer<RemixNode> {
	return async (node, init) => {
		let html = await renderToString(node);
		let headers = new Headers(init?.headers);
		headers.set("content-type", "text/html; charset=utf-8");
		return new Response(html, { ...init, headers });
	};
}

/** A router that answers every address with the default handler, in the language it asks for. */
function createTestRouter() {
	return createRouter({
		middleware: [
			asyncContext(),
			seedAuth(),
			i18n as Middleware,
			testAssets(),
			renderWith(createTestRenderer) as Middleware,
		],
		defaultHandler,
	});
}

describe("default handler", () => {
	test("renders the not-found page with a 404 status for any unmatched route", async () => {
		/**
		 * The real `i18n` middleware runs here because `defaultHandler` renders its
		 * copy through `ctx.intl.t()`, and the global middleware (`app/initializers/router.tsx`)
		 * wraps the whole router, `defaultHandler` included.
		 */
		let router = createTestRouter();

		let response = await router.fetch(new Request("https://uptime.test/this-route-does-not-exist"));

		expect(response.status).toBe(404);
		let body = await response.text();
		expect(body).toContain("Page Not Found");
		expect(body).toContain("The page you're looking for doesn't exist or may have moved.");
		expect(body).toContain("Go back home");
	});

	test("declares the language its copy is written in", async () => {
		let response = await createTestRouter().fetch(
			new Request("https://uptime.test/this-route-does-not-exist", {
				headers: { "Accept-Language": "es" },
			}),
		);

		expect(await response.text()).toContain('<html lang="es"');
	});
});
