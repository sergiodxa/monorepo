/**
 * Tests the public page cache: a `200` HTML page declares the deploy-lifetime
 * shared policy and merges `Accept-Language` into its `Vary`.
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
	router.get("/features/offline", () => response);
	return router.fetch(new Request("https://reader.test/features/offline", { method }));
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
	});

	test("keeps a policy the controller already chose", async () => {
		let response = await fetchPage(page({ headers: { "Cache-Control": "no-store" } }));

		expect(response.headers.get("Cache-Control")).toBe("no-store");
		expect(response.headers.get("Cache-Tag")).toBeNull();
	});

	test("leaves a redirect without language Vary", async () => {
		let response = await fetchPage(Response.redirect("https://reader.test/docs", 302));

		expect(response.status).toBe(302);
		expect(response.headers.get("Vary")).toBeNull();
	});
});
