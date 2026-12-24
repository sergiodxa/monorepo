/**
 * Checks how large a body the app's own router takes: every form stays within the limit, and a
 * publisher's hub, whose endpoint reads within a limit of its own, always reaches that endpoint.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { env } from "cloudflare:test";
import { describe, expect, test } from "vitest";

import { createWebRouter } from "~/app/initializers/router";
import routes from "~/routes/web";

/** Declares a body just past the router's limit, which is refused on the header alone. */
async function post(path: string): Promise<number> {
	let router = createWebRouter({ kv: env.KV, cookieSecret: "test-cookie-secret", secure: false });
	let response = await router.fetch(
		new Request(new URL(path, "https://reader.test"), {
			method: "POST",
			headers: { "Content-Type": "text/plain", "Content-Length": String(2 * 1024 * 1024 + 1) },
			body: "a",
		}),
	);
	return response.status;
}

describe("a body over the limit", () => {
	test("is refused on a form", async () => {
		expect(await post(routes.feeds.import.href())).toBe(413);
	});

	test("still reaches the hub callback, which answers a delivery it never asked for", async () => {
		expect(await post(routes.websub.action.href({ feedId: "feed-1", token: "unknown" }))).toBe(410);
	});
});
