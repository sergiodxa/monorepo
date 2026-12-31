/**
 * Tests a story's cast in a real browser: whether a profile is reviewed shows on a phone and on a
 * desktop, beside a tagline of any length.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { RemixNode } from "remix/component";
import type { RenderResult } from "remix/component/test";

import { render } from "remix/component/test";
import { expect, onTestFinished, test, vi } from "vitest";

import stories from "~/resources/views/cms/characters.stories";

/** The content width of a phone 390 pixels wide, past the gutters. */
const PHONE = 358;

vi.mock("~/resources/layouts/cms", async () => {
	let { CMSPane } = await import("~/app/test/stories-cms");
	return { CMSLayout: CMSPane };
});

/** Draws a page's content as wide as the CMS gives it in a window, until the test ends. */
function open(page: RemixNode, width: number): RenderResult {
	let host = document.createElement("div");
	host.style.inlineSize = `${width}px`;
	document.body.appendChild(host);
	let mounted = render(page, { container: host });
	onTestFinished(() => mounted.cleanup());
	return mounted;
}

test.each([PHONE, 966])("shows each profile's state in %i pixels", (width) => {
	let page = open(stories.oneToReview(), width);
	let states = page.$$('td[data-type="status"]');
	let edge = page.container.getBoundingClientRect().right;

	expect(states).toHaveLength(3);
	for (let state of states) {
		expect(state.getBoundingClientRect().right).toBeLessThanOrEqual(edge);
	}
});
