/**
 * Tests the personal-site demos through the real router: every page a site lists answers
 * `noindex` with a title, every link it draws under the site resolves, and an unknown path
 * answers the site's own 404.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { parseDocument } from "@sdxc/html/document";
import { unwrap } from "@sdxc/result";
import { describe, expect, test } from "vitest";

import { fetchApp } from "~/app/test/router";
import {
	demoPersonalHref,
	findDemoPersonalSite,
	listDemoPersonalSlugs,
} from "~/resources/views/demo-personal";

/** Every personal site with the pages it lists, loaded once for the table-driven tests below. */
let sites = await Promise.all(
	listDemoPersonalSlugs().map(async (slug) => {
		let site = (await findDemoPersonalSite(slug))!;
		return { slug, site, pages: await site.pages() };
	}),
);

/** Reads a page's body as a document. */
async function read(path: string) {
	let response = await fetchApp(path);
	return { response, page: unwrap(parseDocument(await response.text())) };
}

describe.each(sites)("the $slug personal site", ({ pages, slug }) => {
	let href = demoPersonalHref(slug);

	test("lists its home and more than a handful of pages", () => {
		expect(pages).toContain("");
		expect(pages.length).toBeGreaterThan(8);
	});

	test("answers every page it lists noindex, with a title and a main landmark", async () => {
		for (let path of pages) {
			let { page, response } = await read(href(path));
			expect(response.status, path).toBe(200);
			expect(page.querySelector('meta[name="robots"]')?.getAttribute("content"), path).toContain(
				"noindex",
			);
			expect(page.querySelector("title")?.textContent?.trim(), path).not.toBe("");
			expect(page.querySelector("main"), path).not.toBeNull();
		}
	});

	test("draws only links that resolve, on every page it lists", async () => {
		let root = href();
		let seen = new Set<string>();
		for (let path of pages) {
			let { page } = await read(href(path));
			for (let anchor of Array.from(page.querySelectorAll("a[href]"))) {
				let target = anchor.getAttribute("href") ?? "";
				let bare = target.split("#")[0] ?? "";
				if (!bare.startsWith(root) || seen.has(bare)) continue;
				seen.add(bare);
				let response = await fetchApp(bare);
				expect([200, 301, 302, 303], `${bare} linked from ${path || "home"}`).toContain(
					response.status,
				);
			}
		}
	});

	test("answers an unknown path with its own 404 page", async () => {
		let { page, response } = await read(href("no-such-room/at-all"));
		expect(response.status).toBe(404);
		expect(page.querySelector("main")).not.toBeNull();
	});
});
