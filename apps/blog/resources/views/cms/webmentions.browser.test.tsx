/**
 * Tests the webmentions queue in a real browser: the buttons that decide on a mention stay in view
 * on a laptop and on a phone, beside sources and paths of any length.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { RemixNode } from "remix/component";
import type { RenderResult } from "remix/component/test";

import { render } from "remix/component/test";
import { expect, onTestFinished, test, vi } from "vitest";

import stories from "~/resources/views/cms/webmentions.stories";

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

test.each([PHONE, 966])("keeps every decision in view in %i pixels", (width) => {
	let page = open(stories.pending(), width);
	let decisions = page.$$('button[name="decision"]');
	let edge = page.container.getBoundingClientRect().right;

	expect(decisions.length).toBeGreaterThan(0);
	for (let decision of decisions) {
		expect(decision.getBoundingClientRect().right).toBeLessThanOrEqual(edge);
	}
});
