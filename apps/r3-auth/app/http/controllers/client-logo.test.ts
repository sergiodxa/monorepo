/**
 * Router-level tests of an app's public logo address: the hosted file and its revalidation,
 * the redirect for a logo hosted elsewhere, and the answer for an app with neither.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { beforeEach, describe, expect, test } from "vitest";

import type { TestApp } from "~/app/test/http";
import type { Fixtures } from "~/app/test/seed";

import { createTestApp } from "~/app/test/http";
import { ORIGIN, seed } from "~/app/test/seed";
import routes from "~/routes/web";

const BYTES = new Uint8Array([1, 2, 3]);

let app: TestApp;
let fixtures: Fixtures;

beforeEach(async () => {
	app = await createTestApp();
	fixtures = await seed(app);
});

/** Asks for a client's logo, as a page showing it does. */
async function logo(clientId: string, headers: Record<string, string> = {}): Promise<Response> {
	let path = routes.clientLogo.href({ clientId });
	return await app.fetch(new Request(`${ORIGIN}${path}`, { headers, redirect: "manual" }));
}

/** Checks what every logo answer promises the sites that show it. */
function expectPublic(response: Response): void {
	expect(response.headers.get("cache-control")).toBe("public, max-age=300");
	expect(response.headers.get("cloudflare-cdn-cache-control")).toBe("public, max-age=86400");
	expect(response.headers.get("cache-tag")).toBe(`logo:${fixtures.clientId}`);
	expect(response.headers.get("cross-origin-resource-policy")).toBe("cross-origin");
	expect(response.headers.get("x-content-type-options")).toBe("nosniff");
	expect(response.headers.has("set-cookie")).toBe(false);
}

describe("GET /client/:clientId/logo", () => {
	test("serves the hosted logo, and answers 304 while the reader's copy is current", async () => {
		await app.avatars.put(`logos/${fixtures.clientId}`, BYTES);
		await app.models.clients.edit(fixtures.clientId, { logo_uploaded_at: 1 });

		let response = await logo(fixtures.clientId);
		expect(response.status).toBe(200);
		expect(response.headers.get("content-type")).toBe("image/webp");
		expect(new Uint8Array(await response.arrayBuffer())).toEqual(BYTES);
		expectPublic(response);

		let etag = response.headers.get("etag")!;
		let same = await logo(fixtures.clientId, { "if-none-match": etag });
		expect(same.status).toBe(304);
		expectPublic(same);

		await app.avatars.put(`logos/${fixtures.clientId}`, new Uint8Array([9]));
		expect((await logo(fixtures.clientId, { "if-none-match": etag })).status).toBe(200);
	});

	test("redirects to a logo hosted elsewhere", async () => {
		await app.models.clients.edit(fixtures.clientId, {
			logo_url: "https://cdn.example.net/logo.png",
		});

		let response = await logo(fixtures.clientId);

		expect(response.status).toBe(302);
		expect(response.headers.get("location")).toBe("https://cdn.example.net/logo.png");
		expectPublic(response);
	});

	test("answers 404 for an app without a logo and for an unknown one", async () => {
		let known = await logo(fixtures.clientId);
		expect(known.status).toBe(404);
		expectPublic(known);

		let unknown = await logo("nobody");
		expect(unknown.status).toBe(404);
		expect(unknown.headers.get("cache-control")).toBe("public, max-age=300");
	});
});
