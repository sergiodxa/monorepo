/**
 * The cover route: an AniList cover streams with a year-long immutable policy, a refused or
 * failed fetch sends the browser to AniList uncached, and any other path answers 404.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { createRecordingCache } from "@sdxc/workers-cache";
import workersCache from "@sdxc/workers-cache/middleware";
import { http, HttpResponse } from "msw";
import { setupServer } from "msw/node";
import { createRouter } from "remix/router";
import { afterAll, afterEach, beforeAll, describe, expect, test } from "vitest";

import type { AppContext } from "~/app/initializers/router";

import routes from "~/routes/web";

import covers from "./covers";

const COVER =
	"https://s4.anilist.co/file/anilistcdn/media/manga/cover/large/bx33031-LzNWgqS69qAj.jpg";
const HOUSE_PATH = "/covers/anilist/media/manga/cover/large/bx33031-LzNWgqS69qAj.jpg";

const server = setupServer();

beforeAll(() => server.listen({ onUnhandledRequest: "error" }));
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

/** A router with only the cover route, behind the cache middleware that applies its policy. */
function coverRouter() {
	let router = createRouter<AppContext>({
		middleware: [workersCache({ cache: () => createRecordingCache() })],
	});
	router.map(routes.covers, covers);
	return router;
}

describe("covers", () => {
	test("streams an AniList cover with a year-long immutable policy", async () => {
		server.use(
			http.get(COVER, () =>
				HttpResponse.arrayBuffer(new Uint8Array([1, 2, 3]).buffer, {
					headers: { "Content-Type": "image/jpeg" },
				}),
			),
		);
		let response = await coverRouter().fetch(`https://sergiodxa.com${HOUSE_PATH}`, {
			headers: { "Sec-Fetch-Site": "same-origin", Referer: "https://sergiodxa.com/library" },
		});
		expect(response.status).toBe(200);
		expect(response.headers.get("Content-Type")).toBe("image/jpeg");
		expect(response.headers.get("Cache-Control")).toContain("immutable");
		expect(response.headers.get("Cross-Origin-Resource-Policy")).toBe("same-origin");
		expect(new Uint8Array(await response.arrayBuffer())).toEqual(new Uint8Array([1, 2, 3]));
	});

	test("sends the browser to AniList, uncached, when AniList rate limits the Worker", async () => {
		server.use(http.get(COVER, () => new HttpResponse(null, { status: 429 })));
		let response = await coverRouter().fetch(`https://sergiodxa.com${HOUSE_PATH}`);
		expect(response.status).toBe(307);
		expect(response.headers.get("Location")).toBe(COVER);
		expect(response.headers.get("Cache-Control")).toBe("no-store");
	});

	test("sends another site's page to AniList without fetching the cover", async () => {
		let response = await coverRouter().fetch(`https://sergiodxa.com${HOUSE_PATH}`, {
			headers: { "Sec-Fetch-Site": "cross-site" },
		});
		expect(response.status).toBe(307);
		expect(response.headers.get("Location")).toBe(COVER);
		expect(response.headers.get("Cache-Control")).toBe("no-store");
	});

	test("treats a subdomain's page as another site", async () => {
		let response = await coverRouter().fetch(`https://sergiodxa.com${HOUSE_PATH}`, {
			headers: { "Sec-Fetch-Site": "same-site" },
		});
		expect(response.status).toBe(307);
	});

	test("judges a browser without Sec-Fetch-Site by its Referer", async () => {
		let response = await coverRouter().fetch(`https://sergiodxa.com${HOUSE_PATH}`, {
			headers: { Referer: "https://elsewhere.com/page" },
		});
		expect(response.status).toBe(307);
		expect(response.headers.get("Location")).toBe(COVER);
	});

	test("refuses a path that is not an AniList cover", async () => {
		let response = await coverRouter().fetch(
			"https://sergiodxa.com/covers/anilist/../../etc/passwd",
		);
		expect(response.status).toBe(404);
		let other = await coverRouter().fetch("https://sergiodxa.com/covers/evil/media/x.jpg");
		expect(other.status).toBe(404);
	});
});
