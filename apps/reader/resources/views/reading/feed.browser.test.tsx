/**
 * Holds a feed's menus to being readable in a browser that lays them out: the option in force
 * against its own fill, and the folder a feed is in as one word beside a long row.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { RenderResult } from "remix/component/test";

import { createTranslator } from "@sdxc/i18n";
import { render } from "remix/component/test";
import { afterEach, describe, expect, test, vi } from "vitest";
import { page } from "vitest/browser";

import { STORY_FOLDERS, storyFeed } from "~/app/test/story-library";
import en from "~/resources/locales/en";

import "@sdxc/ui/reset.css";
import "~/resources/css/colors.css";
import "@sdxc/ui/theme.css";

/** Who is reading is kept in the server's request context, so here it is always the reader. */
vi.doMock("~/app/services/support/visited-viewer", () => ({
	getVisitedViewer: () => null,
	offers: () => true,
}));

/** The document reads the same request context, and nothing here draws one. */
vi.doMock("~/resources/layouts/document", () => ({ default: () => () => null }));

let { FeedActions } = await import("~/resources/views/reading/feed");

/** English copy, built here because the app's translator also wires the server logger. */
const INTL = createTranslator({
	resources: { en },
	supportedLanguages: ["en"],
	fallbackLanguage: "en",
})("en").intl;

let mounted: RenderResult | undefined;

afterEach(async () => {
	mounted?.cleanup();
	mounted = undefined;
	await page.viewport(414, 896);
});

/** Mounts a feed's controls and opens the menu holding what is decided once. */
function mountMenu() {
	mounted = render(
		<FeedActions
			intl={INTL}
			feed={storyFeed()}
			folders={STORY_FOLDERS}
			changes
			changesPosts
			leavesFeeds
		/>,
	);
	press("more-feed_harbor");
	return mounted.container;
}

/** Presses the control that opens the menu under `id`. */
function press(id: string) {
	let control = mounted?.container.querySelector<HTMLElement>(`[commandfor="${id}"]`);
	if (!control) throw new Error(`Nothing opens ${id}`);
	control.click();
}

describe("FeedActions", () => {
	test("keeps the folder a feed is in on one line on a phone", async () => {
		await page.viewport(390, 800);
		let row = mountMenu().querySelector('[commandfor="folder-feed_harbor"]');
		let value = row?.querySelector(":scope > span:last-child");

		expect(value?.textContent).toBe("News");
		expect(value?.getBoundingClientRect().height).toBeLessThan(20);
	});

	test("sets the span of the option in force in the ink of its fill", () => {
		let container = mountMenu();
		press("velocity-feed_harbor");
		let chosen = container.querySelector<HTMLElement>(
			'#velocity-feed_harbor [aria-selected="true"]',
		);
		let detail = chosen?.querySelector("span:last-child");
		if (!chosen || !detail) throw new Error("No option is in force");

		expect(getComputedStyle(detail).color).toBe(getComputedStyle(chosen).color);
	});
});
