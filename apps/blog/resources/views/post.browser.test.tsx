/**
 * Tests a post page's layout in a real browser: what others wrote about the post stays inside a
 * phone's screen, whatever they pasted.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { expect, onTestFinished, test } from "vitest";

import { openPage, overflowing } from "~/app/test/page-frame";
import stories from "~/resources/views/post.stories";

test("keeps a mention holding a long address inside the screen", async () => {
	let page = await openPage(stories.articleWithMentions(), 390);
	onTestFinished(page.close);

	expect(overflowing(page.document)).toEqual([]);
});
