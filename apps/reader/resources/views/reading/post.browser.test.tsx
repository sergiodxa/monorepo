/**
 * Holds a post's own page to its column in a browser that lays it out: a title stays inside a
 * phone however long its words are, and the two things a reader does with a post share a line.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { RenderResult } from "remix/component/test";

import { createTranslator } from "@sdxc/i18n";
import { render } from "remix/component/test";
import { afterEach, describe, expect, test, vi } from "vitest";

import { storyFeed, storyItem } from "~/app/test/story-library";
import en from "~/resources/locales/en";

import "@sdxc/ui/reset.css";
import "~/resources/css/colors.css";
import "@sdxc/ui/theme.css";

/** Who is reading is kept in the server's request context, so here it is always the reader. */
vi.doMock("~/app/services/support/visited-viewer", () => ({
	getVisitedViewer: () => null,
	offers: () => true,
}));

let { default: PostPage } = await import("~/resources/views/reading/post");

/** English copy, built here because the app's translator also wires the server logger. */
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

/** Mounts a post titled `title` in a column as wide as a phone leaves it. */
function mountPost(title: string) {
	mounted = render(
		<div style={{ inlineSize: "358px" }}>
			<PostPage
				intl={INTL}
				locale="en"
				post={{
					item: storyItem({ title }),
					feed: storyFeed(),
					enclosure: null,
					fullText: false,
					extract: false,
				}}
				changesPosts
				returnTo="/reading"
				article={null}
				articleSrc="/article"
			/>
		</div>,
	);
	return mounted.container;
}

/** Where the middle of an element's own text sits on the page. */
function textMiddle(element: Element | null | undefined) {
	if (!element) throw new Error("The page is missing a control");
	let range = document.createRange();
	range.selectNodeContents(element);
	let box = range.getBoundingClientRect();
	return box.top + box.height / 2;
}

describe("PostPage", () => {
	test("breaks a title's word that is longer than the column", () => {
		let title = mountPost(
			"Donaudampfschifffahrtselektrizitätenhauptbetriebswerkbauunterbeamtengesellschaft",
		).querySelector("h1");

		expect(title?.scrollWidth).toBeLessThanOrEqual(358);
	});

	test("keeps saving the post level with opening it", () => {
		let page = mountPost("The night ferry returns");
		let save = [...page.querySelectorAll("form button [data-toggle-content]")].find(
			(span) => span.textContent === "Save" && span.getBoundingClientRect().height > 0,
		);
		let open = page.querySelector('header a[target="_blank"]');

		expect(Math.abs(textMiddle(save) - textMiddle(open))).toBeLessThanOrEqual(1);
	});
});
