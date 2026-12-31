/**
 * Tests the press kit's look in a real browser: the ring around the avatar and the mat of a photo
 * take the page's own ground, and the formats of a row start their text at one height.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { expect, onTestFinished, test } from "vitest";

import { openPage } from "~/app/test/page-frame";
import stories from "~/resources/views/press.stories";

test("rings the avatar and mats the photos with the page's own ground", async () => {
	let page = await openPage(stories.english(), 1280);
	onTestFinished(page.close);
	let style = (selector: string) =>
		page.document.defaultView!.getComputedStyle(page.document.querySelector(selector)!);
	let probe = page.document.body.appendChild(page.document.createElement("i"));
	probe.style.backgroundColor = "var(--ui-neutral-bg-tint)";
	let ground = style("body > i").backgroundColor;

	expect(ground).not.toBe("rgba(0, 0, 0, 0)");
	expect(style("main header img:last-child").borderTopColor).toBe(ground);
	expect(style("section[aria-labelledby='photos'] figure img").backgroundColor).toBe(ground);
});

test("starts the text of every format in a row at one height", async () => {
	let page = await openPage(stories.english(), 1280);
	onTestFinished(page.close);
	let cards = Array.from(
		page.document.querySelectorAll("section[aria-labelledby='formats'] dl > div"),
	).slice(0, 3);
	let tops = cards.map(
		(card) => card.lastElementChild!.getBoundingClientRect().top - card.getBoundingClientRect().top,
	);

	expect(tops).toHaveLength(3);
	expect(new Set(tops).size).toBe(1);
});
