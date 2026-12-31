/**
 * Tests the home page's layout in a real browser: a title with no place to break stays inside a
 * phone's screen.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { expect, onTestFinished, test } from "vitest";

import { openPage, overflowing } from "~/app/test/page-frame";
import stories from "~/resources/views/feed.stories";

test("breaks an address too long for the screen", async () => {
	let page = await openPage(stories.longAndUnpublished(), 390);
	onTestFinished(page.close);

	expect(overflowing(page.document)).toEqual([]);
});
