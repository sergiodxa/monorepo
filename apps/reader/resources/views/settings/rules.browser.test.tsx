/**
 * Holds a filter looking for a long address to its own column on a phone, clear of the button
 * that deletes it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { RenderResult } from "remix/component/test";

import { createTranslator } from "@sdxc/i18n";
import { render } from "remix/component/test";
import { afterEach, expect, test, vi } from "vitest";
import { page } from "vitest/browser";

import { STORY_RULES } from "~/app/test/story-settings";
import en from "~/resources/locales/en";

import "@sdxc/ui/reset.css";
import "~/resources/css/colors.css";
import "@sdxc/ui/theme.css";

vi.doMock("~/app/services/support/visited-viewer", () => ({
	getVisitedViewer: () => null,
	offers: () => true,
}));
vi.doMock("~/resources/layouts/document", () => ({ default: () => () => null }));

let { default: RulesPage } = await import("~/resources/views/settings/rules");

/** The app's own English, as a request would carry it. */
const INTL = createTranslator({
	resources: { en },
	supportedLanguages: ["en"],
	fallbackLanguage: "en",
})("en").intl;

let mounted: RenderResult | undefined;

afterEach(() => {
	mounted?.cleanup();
	mounted = undefined;
});

test("keeps a long address clear of the button beside it", async () => {
	await page.viewport(375, 812);
	mounted = render(
		<RulesPage
			intl={INTL}
			locale="en"
			held={STORY_RULES.filter((rule) => rule.field === "url")}
			feeds={[]}
			entitled
			changesFilters
			changesPosts
			note={null}
			candidate={null}
			preview={null}
			entries={[]}
			saving
			returnTo="/rules"
		/>,
	);
	let button = mounted.container.querySelector('form[method="post"] button');
	let sentence = [...mounted.container.querySelectorAll("*")].find(
		(element) =>
			element.childElementCount === 0 && element.textContent?.startsWith("When the link"),
	);
	if (!button || !sentence) throw new Error("The filter is missing a piece");
	let words = document.createRange();
	words.selectNodeContents(sentence);

	expect(words.getBoundingClientRect().right).toBeLessThanOrEqual(
		button.getBoundingClientRect().left,
	);
});
