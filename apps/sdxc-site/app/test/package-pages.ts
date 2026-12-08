/**
 * The crawl over every package page the sitemap lists, cut into slices that each run as their
 * own test file, so the 1,400-odd pages and their Markdown twins spread across workers. A page
 * lands in a slice by its position in the sitemap, which keeps the slices the same size.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import { fetchApp } from "~/app/test/router";

/** How many test files the crawl is cut into; `pkg/pages/` holds one `<n>.test.ts` for each. */
export const PACKAGE_PAGE_SLICES = 4;

/** The paths `/sitemap.xml` lists under `/pkg`, read from the sitemap the site serves. */
export async function listedPackagePaths(): Promise<string[]> {
	let body = await (await fetchApp("/sitemap.xml")).text();
	return [...body.matchAll(/<loc>https:\/\/sdxc\.dev(\/pkg[^<]*)<\/loc>/g)].map(
		(match) => match[1] ?? "",
	);
}

/**
 * Registers the crawl over slice `slice` (from 1 to {@link PACKAGE_PAGE_SLICES}): every page in
 * it answers 200, and so does its `.md` twin.
 *
 * @example describePackagePages(2)
 */
export function describePackagePages(slice: number): void {
	describe(`the sitemap's package pages, slice ${slice} of ${PACKAGE_PAGE_SLICES}`, () => {
		test("each answers 200, and its Markdown twin too", async () => {
			let paths = (await listedPackagePaths()).filter(
				(_, index) => index % PACKAGE_PAGE_SLICES === slice - 1,
			);
			let failed: string[] = [];

			expect(paths.length).toBeGreaterThan(0);
			for (let path of paths) {
				let page = await fetchApp(path);
				let twin = await fetchApp(path === "/pkg" ? "/pkg.md" : `${path}.md`);
				if (page.status !== 200) failed.push(`${path} ${page.status}`);
				if (twin.status !== 200) failed.push(`${path}.md ${twin.status}`);
			}

			expect(failed).toEqual([]);
		}, 300_000);
	});
}
