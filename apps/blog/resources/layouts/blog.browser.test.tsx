/**
 * Tests the blog layout in a real browser: on a wide page, the header and the footer share their
 * edges with the landing bands between them.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { expect, onTestFinished, test } from "vitest";

import { openPage } from "~/app/test/page-frame";
import stories from "~/resources/views/apps.stories";

test.each([390, 800, 1280])("lines the header up with the bands at %ipx", async (width) => {
	let page = await openPage(stories.english(), width);
	onTestFinished(page.close);
	let start = (selector: string) =>
		page.document.querySelector(selector)!.getBoundingClientRect().left;

	expect(start("header .h-card")).toBe(start("main h1"));
	expect(start("footer")).toBe(start("main h1"));
});
