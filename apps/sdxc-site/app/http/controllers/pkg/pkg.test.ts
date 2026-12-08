/**
 * Tests for every package's site through the real router: each page the sitemap lists answers,
 * each page answers as Markdown by its `.md` address or by `Accept`, and each former address
 * reaches its new page in one permanent redirect.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import { fetchApp } from "~/app/test/router";

/** The paths `/sitemap.xml` lists under `/pkg`, read from the sitemap the site serves. */
async function listedPackagePaths(): Promise<string[]> {
	let body = await (await fetchApp("/sitemap.xml")).text();
	return [...body.matchAll(/<loc>https:\/\/sdxc\.dev(\/pkg[^<]*)<\/loc>/g)].map(
		(match) => match[1] ?? "",
	);
}

describe("the sitemap's package pages", () => {
	test("each answers 200, and its Markdown twin too", async () => {
		let paths = await listedPackagePaths();
		let failed: string[] = [];

		expect(paths).toContain("/pkg");
		expect(paths).toContain("/pkg/desktop/guides/macos/clipboard");
		expect(paths).toContain("/pkg/icons/gallery");

		for (let path of paths) {
			let page = await fetchApp(path);
			let twin = await fetchApp(path === "/pkg" ? "/pkg.md" : `${path}.md`);
			if (page.status !== 200) failed.push(`${path} ${page.status}`);
			if (twin.status !== 200) failed.push(`${path}.md ${twin.status}`);
		}

		expect(failed).toEqual([]);
	}, 300_000);
});

describe("content negotiation", () => {
	test("answers Markdown to a reader that asks for it, varying on Accept", async () => {
		for (let path of ["/pkg", "/pkg/result", "/pkg/result/api", "/pkg/desktop/guides"]) {
			let response = await fetchApp(path, { headers: { Accept: "text/markdown" } });
			let twin = await (await fetchApp(path === "/pkg" ? "/pkg.md" : `${path}.md`)).text();

			expect(response.headers.get("content-type"), path).toContain("text/markdown");
			expect(response.headers.get("vary")?.toLowerCase(), path).toContain("accept");
			expect(await response.text(), path).toBe(twin);
		}
	});

	test("answers the `.md` address with Markdown alone, whatever the reader accepts", async () => {
		let response = await fetchApp("/pkg/result.md", { headers: { Accept: "text/html" } });

		expect(response.headers.get("content-type")).toContain("text/markdown");
		expect(response.headers.get("vary")?.toLowerCase() ?? "").not.toContain("accept");
	});

	test("answers a plain 404 to a `.md` address that names nothing", async () => {
		for (let path of ["/pkg/no-such-package.md", "/pkg/result/no-such-kind.md"]) {
			let response = await fetchApp(path);

			expect(response.status, path).toBe(404);
			expect(response.headers.get("content-type"), path).toContain("text/plain");
		}
	});

	test("answers 404 to any extension other than `.md`", async () => {
		for (let path of ["/pkg.json", "/pkg/result.json", "/pkg/result/api.txt"]) {
			expect((await fetchApp(path)).status, path).toBe(404);
		}
	});

	test("answers HTML to a browser, varying on Accept so a cache keeps both", async () => {
		let response = await fetchApp("/pkg/result", { headers: { Accept: "text/html" } });

		expect(response.headers.get("content-type")).toContain("text/html");
		expect(response.headers.get("vary")?.toLowerCase()).toContain("accept");
	});

	test("gives each variant its own ETag", async () => {
		let html = await fetchApp("/pkg/result");
		let markdown = await fetchApp("/pkg/result", { headers: { Accept: "text/markdown" } });

		expect(html.headers.get("etag")).not.toBe(markdown.headers.get("etag"));
	});
});

describe("former addresses", () => {
	test.each([
		["/api", "/pkg"],
		["/api/result?tab=bun", "/pkg/result?tab=bun"],
		["/api/result.md", "/pkg/result.md"],
		["/api/u/p", "/pkg/u/utilities/p"],
		["/api/ui/badge", "/pkg/ui/components/badge"],
		["/api/ui/theming", "/pkg/ui/guides/theming"],
		["/api/ui/mixins/hotkey.md", "/pkg/ui/mixins/hotkey.md"],
		["/api/icons/heart", "/pkg/icons/gallery?q=heart"],
		["/docs/packages/result", "/pkg/result"],
		["/docs/desktop-apps/first-app", "/pkg/desktop/guides/first-app"],
		["/docs/macos-apis/clipboard.md", "/pkg/desktop/guides/macos/clipboard.md"],
		["/docs/sdxc/deploy", "/pkg/kit/guides/deploy"],
		["/docs/visual-novels/first-novel", "/pkg/novel/guides/first-novel"],
		["/docs/content-and-feeds/markdown-frames", "/pkg/markdown/guides/frames"],
	])("sends %s to %s in one hop", async (from, to) => {
		let response = await fetchApp(from);

		expect([301, 308]).toContain(response.status);
		expect(response.headers.get("location")).toBe(to);
		expect((await fetchApp(to)).status).toBe(200);
	});
});

describe("the entry page", () => {
	test("forwards an old #anchor that names an API heading to the API page", async () => {
		let body = await (await fetchApp("/pkg/result")).text();

		expect(body).toContain("api-anchor-forward");
		expect(body).toContain("/pkg/result/api");
	});
});
