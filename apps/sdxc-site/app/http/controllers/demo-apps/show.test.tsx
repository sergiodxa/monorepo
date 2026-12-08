/**
 * Tests `/showcase/:slug/demo(/*page)` for what holds across the demo apps: the catalogue, the
 * page cache, an unknown app's 404, and that every app has its own route-check file in `show/`,
 * where each app's screens, links, toasts and posts run as a file of their own.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { readdir } from "node:fs/promises";

import { describe, expect, test } from "vitest";

import { fetchApp } from "~/app/test/router";
import { listDemoAppSlugs } from "~/resources/views/demo-apps";

describe("GET /showcase/:slug/demo", () => {
	test("the catalogue holds a dashboard, a CMS, an inbox, a chat assistant, a social network and an issue tracker", () => {
		expect(listDemoAppSlugs()).toEqual(
			expect.arrayContaining(["cairn", "chorus", "inkwell", "pulse", "relay", "tern"]),
		);
	});

	test("every demo app has its route checks in show/<slug>.test.tsx", async () => {
		let files = await readdir(new URL("./show/", import.meta.url));
		let covered = files
			.filter((file) => file.endsWith(".test.tsx"))
			.map((file) => file.slice(0, -".test.tsx".length))
			.sort();

		expect(covered).toEqual(listDemoAppSlugs());
	});

	test("caches each query state and layout cookie apart, and never a toast's page", async () => {
		let tag = async (path: string, cookie = "") =>
			(await fetchApp(path, { headers: cookie === "" ? {} : { Cookie: cookie } })).headers.get(
				"ETag",
			);
		let plain = await tag("/showcase/pulse/demo/services");
		let filtered = await tag("/showcase/pulse/demo/services?status=down");
		let collapsed = await tag("/showcase/pulse/demo/services", "ui-app-shell-collapsed=1");
		let unrelated = await tag("/showcase/pulse/demo/services", "theme=dark");
		let toast = await fetchApp("/showcase/pulse/demo/services?toast=service-paused.1a2b3c4d");

		expect(plain).toBeTruthy();
		expect(new Set([plain, filtered, collapsed]).size).toBe(3);
		expect(unrelated).toBe(plain);
		expect(toast.headers.get("ETag")).toBeNull();
		expect(toast.headers.get("Cache-Control")).toBeNull();

		let revalidated = await fetchApp("/showcase/pulse/demo/services", {
			headers: { "If-None-Match": plain! },
		});
		expect(revalidated.status).toBe(304);
	});

	test("an unknown app answers the site's 404", async () => {
		expect((await fetchApp("/showcase/no-such-app/demo")).status).toBe(404);
	});
});

describe("POST /showcase/:slug/demo(/*page)", () => {
	test("an unknown app answers 404", async () => {
		let response = await fetchApp("/showcase/no-such-app/demo/anything", {
			method: "POST",
			body: new URLSearchParams({ name: "x" }),
		});
		expect(response.status).toBe(404);
	});
});
