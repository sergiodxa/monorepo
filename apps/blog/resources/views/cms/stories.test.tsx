/**
 * Covers what a story's page says before it has chapters, and which chapter readers have reached
 * when a later one is scheduled.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { RemixNode } from "remix/component";

import { renderToString } from "remix/component/server";
import { describe, expect, test } from "vitest";

import stories from "~/resources/views/cms/stories.stories";

/** The page's HTML with its comments out, so a sentence split over two values reads whole. */
async function html(page: RemixNode): Promise<string> {
	let markup = await renderToString(page);
	return markup.replaceAll(/<!--.*?-->/gs, "").replaceAll(/\s+/g, " ");
}

describe("a story with no chapters", () => {
	test("asks for one, with no table", async () => {
		let page = await html(stories.withoutCover());

		expect(page).toContain("Add a chapter or import them");
		expect(page).not.toContain("Every chapter is published");
		expect(page).not.toContain('aria-label="Chapters"');
	});
});

test("counts a chapter as out once its time comes", async () => {
	let page = await html(stories.published());

	expect(page).toContain("Out through chapter 2.");
});
