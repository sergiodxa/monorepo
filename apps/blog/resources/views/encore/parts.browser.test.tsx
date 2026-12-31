/**
 * Measures the pieces Encore's pages share in a real browser: the sparkles shine in the gutters
 * of the page and leave its column of text clear, on a phone and on a wide screen.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { expect, onTestFinished, test } from "vitest";

import { openPage } from "~/app/test/page-frame";
import { encoreBand } from "~/app/test/story-bands";
import { Sparkles } from "~/resources/views/encore/parts";

/** The narrowest gutter of a page, in pixels. */
const GUTTER = 16;

test.each([320, 390, 1440])("keeps every sparkle in the gutters at %ipx", async (width) => {
	let page = await openPage(encoreBand(<Sparkles seed={9} count={20} />), width);
	onTestFinished(page.close);
	let gutter = Math.max(GUTTER, (width - 72 * GUTTER) / 2);
	let sparkles = Array.from(
		page.document.querySelectorAll<HTMLElement>("span[aria-hidden] > span"),
	);

	expect(sparkles).toHaveLength(20);
	for (let { offsetLeft, offsetWidth } of sparkles) {
		let clear = offsetLeft + offsetWidth <= gutter + 1 || offsetLeft >= width - gutter - 1;
		expect(clear, `${offsetLeft}px, ${offsetWidth}px wide`).toBe(true);
	}
});
