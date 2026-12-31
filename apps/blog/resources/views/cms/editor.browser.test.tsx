/**
 * Tests the editor's bar in a real browser: on a phone the status, settings, view and save
 * controls of every kind of post share one line.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { RemixNode } from "remix/component";
import type { RenderResult } from "remix/component/test";

import { render } from "remix/component/test";
import { expect, onTestFinished, test, vi } from "vitest";

import articles from "~/resources/views/cms/articles.stories";
import releases from "~/resources/views/cms/releases.stories";
import shortPosts from "~/resources/views/cms/short-posts.stories";
import tutorials from "~/resources/views/cms/tutorials.stories";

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

test.each([
	["article", articles.saved],
	["tutorial", tutorials.saved],
	["note", shortPosts.savedNote],
	["releases post", releases.edit],
])("keeps the actions of a saved %s on one line", (_kind, story) => {
	let page = open(story(), PHONE);
	let save = page.$('button[type="submit"][form]');
	let view = Array.from(page.$$('a[target="_blank"]')).find(
		(link) => link.textContent.trim() === "View",
	);
	if (!save || !view) throw new Error("The bar's actions did not render");

	expect(save.getBoundingClientRect().top).toBeLessThan(view.getBoundingClientRect().bottom);
});
