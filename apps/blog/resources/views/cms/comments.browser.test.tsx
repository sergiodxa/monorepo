/**
 * Tests the moderation queue in a real browser: on a phone a comment's address wraps inside its
 * cell, and a decision keeps its name on one line.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { RemixNode } from "remix/component";
import type { RenderResult } from "remix/component/test";

import { render } from "remix/component/test";
import { expect, onTestFinished, test, vi } from "vitest";

import stories from "~/resources/views/cms/comments.stories";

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

test("wraps an address inside its comment", () => {
	let page = open(stories.pending(), PHONE);
	let body = Array.from(page.$$("td span")).find(
		(span) => span.textContent.startsWith("More theories") && span.children.length === 0,
	);
	if (!body) throw new Error("The comment did not render");

	expect(body.scrollWidth).toBeLessThanOrEqual(body.clientWidth);
});

test("keeps a decision of two words on one line", () => {
	let page = open(stories.spam(), PHONE);
	let [first, second] = page.$$('button[name="decision"]');
	if (!first || !second) throw new Error("The decisions did not render");

	expect(first.textContent).toBe("Not spam");
	expect(first.getBoundingClientRect().height).toBe(second.getBoundingClientRect().height);
});
