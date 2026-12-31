/**
 * Tests the palette reference's layout in a real browser: its cards stay inside a narrow phone.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { expect, onTestFinished, test } from "vitest";

import { openPage, overflowing } from "~/app/test/page-frame";
import stories from "~/resources/views/colors.stories";

test("fits a 320px screen", async () => {
	let page = await openPage(stories.allTokens(), 320);
	onTestFinished(page.close);

	expect(overflowing(page.document)).toEqual([]);
});
