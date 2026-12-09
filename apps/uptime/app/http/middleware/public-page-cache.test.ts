/**
 * Tests the public page cache: a `200` HTML page declares the deploy-lifetime
 * shared policy and merges `Accept-Language` into its `Vary`, while a page that
 * sets a cookie, an error or redirect status, or a non-HTML body keeps the
 * headers its handler gave it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { createRecordingCache } from "@sdxc/workers-cache";
import workersCache from "@sdxc/workers-cache/middleware";
import { createRouter } from "remix/router";
import { describe, expect, test } from "vitest";

import publicPageCache from "~/app/http/middleware/public-page-cache";
import { STATIC_PAGE, TAGS } from "~/app/initializers/cache";

/** Serves one path through workers-cache and the public-page guard. */
function fetchPage(response: Response, method = "GET"): Promise<Response> {
	let cache = createRecordingCache();
	let router = createRouter({
		middleware: [workersCache({ cache: () => cache }), publicPageCache()],
	});
	router.get("/features/monitors", () => response);
	return router.fetch(new Request("https://uptime.test/features/monitors", { method }));
}

/** A rendered HTML page, as `ctx.render` answers it. */
function page(init: ResponseInit = {}): Response {
	let headers = new Headers(init.headers);
	headers.set("Content-Type", "text/html; charset=utf-8");
	return new Response("<!doctype html><p>page</p>", { ...init, headers });
}

describe("publicPageCache", () => {
	test("declares the deploy-lifetime shared policy with language Vary", async () => {
		let response = await fetchPage(page());

		expect(response.headers.get("Cache-Control")).toBe(STATIC_PAGE);
		expect(response.headers.get("Cache-Tag")).toBe(TAGS.bundle());
		expect(response.headers.get("Vary")).toBe("Accept-Language");
		expect(await response.text()).toBe("<!doctype html><p>page</p>");
	});

	test("merges into the Vary the page already declares", async () => {
		let response = await fetchPage(page({ headers: { Vary: "Accept-Encoding" } }));

		expect(response.headers.get("Vary")).toBe("Accept-Encoding, Accept-Language");
	});

	test("keeps the CSP the page carries on the stored response", async () => {
		let csp = "script-src 'nonce-abc' 'strict-dynamic'";
		let response = await fetchPage(page({ headers: { "Content-Security-Policy": csp } }));

		expect(response.headers.get("Content-Security-Policy")).toBe(csp);
		expect(response.headers.get("Cache-Control")).toBe(STATIC_PAGE);
	});

	test("keeps a policy the controller already chose", async () => {
		let response = await fetchPage(page({ headers: { "Cache-Control": "no-store" } }));

		expect(response.headers.get("Cache-Control")).toBe("no-store");
		expect(response.headers.get("Cache-Tag")).toBeNull();
		expect(response.headers.get("Vary")).toBeNull();
	});

	test("leaves a page that sets a cookie uncached by Vary merge", async () => {
		let response = await fetchPage(page({ headers: { "Set-Cookie": "language=es; Path=/" } }));

		expect(response.headers.get("Vary")).toBeNull();
		expect(response.headers.get("Cache-Tag")).toBeNull();
	});

	test.each([404, 500])("leaves a %i page without language Vary", async (status) => {
		let response = await fetchPage(page({ status }));

		expect(response.headers.get("Vary")).toBeNull();
	});

	test("leaves a redirect without language Vary", async () => {
		let response = await fetchPage(Response.redirect("https://uptime.test/docs/overview", 302));

		expect(response.status).toBe(302);
		expect(response.headers.get("Vary")).toBeNull();
	});

	test("leaves a non-HTML answer without language Vary", async () => {
		let response = await fetchPage(Response.json({ ok: true }));

		expect(response.headers.get("Vary")).toBeNull();
	});

	test("leaves a POST without language Vary", async () => {
		let response = await fetchPage(page(), "POST");

		expect(response.headers.get("Vary")).toBeNull();
	});
});
