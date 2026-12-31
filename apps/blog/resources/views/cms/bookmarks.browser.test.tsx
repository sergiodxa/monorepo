/**
 * Tests a bookmark's page in a real browser: the address a check found stays inside its notice on
 * a phone, whatever its length.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { RemixNode } from "remix/component";
import type { RenderResult } from "remix/component/test";

import { render } from "remix/component/test";
import { expect, onTestFinished, test, vi } from "vitest";

import stories from "~/resources/views/cms/bookmarks.stories";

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

test("wraps the new address of a page that moved", () => {
	let page = open(stories.pageMoved(), PHONE);
	let address = page.$('a[href^="https://elsewhere"]');
	let notice = address?.closest('[data-slot="content"]')?.parentElement;
	if (!address || !notice) throw new Error("The notice did not render");

	expect(address.getBoundingClientRect().right).toBeLessThanOrEqual(
		notice.getBoundingClientRect().right,
	);
});
