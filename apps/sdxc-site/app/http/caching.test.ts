/**
 * Tests for the page cache policy's validator. A reader's stored copy is only revalidated
 * against a name for the code that rendered it, so the dev server, whose code changes under
 * one process, answers every request with the page as the code renders it now.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { afterEach, describe, expect, test, vi } from "vitest";

import { withBundleCache } from "./caching";

afterEach(() => {
	vi.unstubAllGlobals();
});

/** A rendered page, as the controller hands it over. */
function page(): Response {
	return new Response("<p>current</p>", { headers: { "content-type": "text/html" } });
}

/** A colo cache that keeps whatever this test stores, keyed by the request URL. */
function memoryCache(): Cache {
	let store = new Map<string, Response>();
	let keyOf = (request: RequestInfo | URL) => {
		if (typeof request === "string") return request;
		if (request instanceof URL) return request.href;
		return request.url;
	};
	return {
		async match(request: RequestInfo | URL) {
			return store.get(keyOf(request))?.clone();
		},
		async put(request: RequestInfo | URL, response: Response) {
			store.set(keyOf(request), response.clone());
		},
	} as Cache;
}

describe(withBundleCache.name, () => {
	test("answers a copy validated against the same build with a 304", async () => {
		vi.stubGlobal("__BUILD_ID__", "b1");
		let first = await withBundleCache(new Request("https://sdxc.com/docs"), page());
		let tag = first.headers.get("ETag") ?? "";

		let second = await withBundleCache(
			new Request("https://sdxc.com/docs", { headers: { "If-None-Match": tag } }),
			page(),
		);

		expect(tag).not.toBe("");
		expect(second.status).toBe(304);
	});

	/**
	 * The dev server once stamped one build for its whole run, so a page cached before an
	 * edit kept answering 304 and the browser kept rendering the markup the edit had fixed.
	 */
	test("renders every dev-server request afresh, whatever the reader holds", async () => {
		vi.stubGlobal("__BUILD_ID__", "b1");
		let stale = await withBundleCache(new Request("https://sdxc.com/docs"), page());
		vi.stubGlobal("__BUILD_ID__", null);

		let response = await withBundleCache(
			new Request("https://sdxc.com/docs", {
				headers: { "If-None-Match": stale.headers.get("ETag") ?? "" },
			}),
			page(),
		);

		expect(response.status).toBe(200);
		expect(response.headers.get("ETag")).toBeNull();
		expect(await response.text()).toBe("<p>current</p>");
	});

	test("keeps a public copy for the life of the build and renders the next deploy", async () => {
		vi.stubGlobal("__BUILD_ID__", "b1");
		vi.stubEnv("PROD", true);
		vi.stubGlobal("caches", { default: memoryCache() });
		let renders = 0;
		let render = () => {
			renders += 1;
			return new Response(`<p>${renders}</p>`, { headers: { "content-type": "text/html" } });
		};
		let request = new Request("https://sdxc.dev/docs");

		let first = await withBundleCache(request, render);
		let second = await withBundleCache(request, render);
		vi.stubGlobal("__BUILD_ID__", "b2");
		let deployed = await withBundleCache(request, render);
		vi.unstubAllEnvs();

		expect(first.headers.get("Cache-Control")).toContain("public");
		expect(first.headers.get("Cache-Control")).toContain("max-age=300");
		expect(first.headers.get("Cache-Control")).toContain("s-maxage=31536000");
		expect(await first.text()).toBe("<p>1</p>");
		expect(await second.text()).toBe("<p>1</p>");
		expect(await deployed.text()).toBe("<p>2</p>");
		expect(renders).toBe(2);
	});

	test("renders a reader who picked a tab instead of handing them the shared copy", async () => {
		vi.stubGlobal("__BUILD_ID__", "b1");
		vi.stubEnv("PROD", true);
		vi.stubGlobal("caches", { default: memoryCache() });
		await withBundleCache(new Request("https://sdxc.dev/docs"), () => new Response("shared"));
		let picked = await withBundleCache(
			new Request("https://sdxc.dev/docs", {
				headers: { Cookie: "ui-code-tabs.package-manager=bun" },
			}),
			() => new Response("picked"),
		);
		vi.unstubAllEnvs();

		expect(await picked.text()).toBe("picked");
		expect(picked.headers.get("Cache-Control")).toContain("private");
	});

	/**
	 * A page renders the reader's remembered code tab, so a copy rendered for a reader who
	 * picked one must stay in their browser and never answer another reader's validator.
	 */
	test("keeps a page rendered for a remembered tab private to the reader", async () => {
		vi.stubGlobal("__BUILD_ID__", "b1");
		vi.stubEnv("PROD", true);
		let shared = await withBundleCache(new Request("https://sdxc.com/docs"), page());
		let picked = await withBundleCache(
			new Request("https://sdxc.com/docs", {
				headers: { Cookie: "ui-code-tabs.package-manager=bun" },
			}),
			page(),
		);
		vi.unstubAllEnvs();

		expect(shared.headers.get("Cache-Control")).toContain("public");
		expect(picked.headers.get("Cache-Control")).toContain("private");
		expect(picked.headers.get("Vary")?.toLowerCase()).toContain("cookie");
		expect(picked.headers.get("ETag")).not.toBe(shared.headers.get("ETag"));
	});
});
