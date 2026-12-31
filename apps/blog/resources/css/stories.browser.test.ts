/**
 * Tests the story page's summary under the stories stylesheet: its opening paragraph stays larger
 * than the rest at every reading size, which a fixed 21px lede once broke by reading smaller than
 * the 23px body text at the largest size. A plain cover in the index holds its whole title.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { afterEach, describe, expect, test } from "vitest";

import STYLESHEET from "./stories.css?raw";

import "@sdxc/ui/reset.css";

/** A summary shaped like the story page's: an opening paragraph and two more. */
const SUMMARY = `
<div class="story-summary">
	<p>Dracaena Malfoy has always known exactly who she is supposed to be.</p>
	<p>Unfortunately, Potter has a habit of ruining things.</p>
	<p>What begins as a schoolyard rivalry slowly becomes something neither of them knows how to name.</p>
</div>`;

/** Mounts the summary with the stylesheet and a reading size, returning each paragraph's size. */
function paragraphSizes(size: string | null): Array<number> {
	let style = document.createElement("style");
	style.dataset.test = "";
	style.textContent = STYLESHEET;
	document.head.appendChild(style);
	document.documentElement.classList.add("stories");
	if (size !== null) document.documentElement.dataset.size = size;
	document.body.innerHTML = SUMMARY;
	return [...document.querySelectorAll(".story-summary p")].map((paragraph) =>
		Number.parseFloat(getComputedStyle(paragraph).fontSize),
	);
}

afterEach(() => {
	document.body.innerHTML = "";
	document.head.querySelector("style[data-test]")?.remove();
	document.documentElement.classList.remove("stories");
	delete document.documentElement.dataset.size;
});

describe("story summary", () => {
	test.each([null, "s", "l", "xl"])("lead with a larger opening at reading size %s", (size) => {
		let [opening, ...rest] = paragraphSizes(size);
		for (let paragraph of rest) expect(opening).toBeGreaterThan(paragraph);
	});
});

describe("story index", () => {
	test("keep a long title inside its plain cover", () => {
		let style = document.createElement("style");
		style.dataset.test = "";
		style.textContent = STYLESHEET;
		document.head.appendChild(style);
		document.documentElement.classList.add("stories");
		document.body.innerHTML = `
<main class="story-index"><ul><li>
	<a href="#"><div class="story-cover blank">An Incomplete Inventory of Things the Tide Has Brought Back</div></a>
	<div><h2>An Incomplete Inventory</h2></div>
</li></ul></main>`;
		let cover = document.querySelector<HTMLElement>(".story-cover")!;

		expect(cover.scrollWidth).toBeLessThanOrEqual(cover.clientWidth);
		expect(cover.offsetHeight / cover.offsetWidth).toBeCloseTo(1.5, 1);
	});
});
