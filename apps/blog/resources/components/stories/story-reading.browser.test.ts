/**
 * Tests the story pages' reading script in a browser: speakers named and colored are the default,
 * a stored speaker choice keeps its meaning across versions while the rest carries over, an
 * open character card closes once the page scrolls instead of covering the text, the time left
 * matches the time the page quotes, and the chapter list opens on the reader's part.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { afterEach, describe, expect, test } from "vitest";

import { readingTime } from "~/resources/views/stories/parts";

import SCRIPT from "../../../public/js/story-reading.js?raw";

/**
 * Runs the reading script as the page's blocking script does, against the current storage; a
 * block around it scopes its constants to the run, so every test can run it afresh.
 */
function runScript(): void {
	let script = document.createElement("script");
	script.textContent = `{${SCRIPT}}`;
	document.head.appendChild(script);
	script.remove();
}

/** Waits for the next frame, after which a scroll or toggle event has been dispatched. */
function nextFrame(): Promise<void> {
	return new Promise((resolve) =>
		requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
	);
}

afterEach(() => {
	localStorage.clear();
	document.body.innerHTML = "";
	for (let key of Object.keys(document.documentElement.dataset))
		delete document.documentElement.dataset[key];
	scrollTo(0, 0);
});

describe("reading settings", () => {
	test("name and color speakers for a reader with no stored settings", () => {
		runScript();
		expect(document.documentElement.dataset.speakers).toBe("both");
	});

	test("read a speaker choice saved under the old default as unset, keeping the rest", () => {
		localStorage.setItem("stories:reading", JSON.stringify({ size: "xl", speakers: "colors" }));
		runScript();
		expect(document.documentElement.dataset.speakers).toBe("both");
		expect(document.documentElement.dataset.size).toBe("xl");
	});

	test("keep a speaker choice the reader made", () => {
		localStorage.setItem("stories:reading", JSON.stringify({ speakers: "colors", version: 2 }));
		runScript();
		expect(document.documentElement.dataset.speakers).toBe("colors");
	});

	test("keep the colors of a reader whose names came with them, and tell the two apart since", () => {
		localStorage.setItem("stories:reading", JSON.stringify({ speakers: "names", version: 2 }));
		runScript();
		expect(document.documentElement.dataset.speakers).toBe("both");

		localStorage.setItem("stories:reading", JSON.stringify({ speakers: "names", version: 3 }));
		runScript();
		expect(document.documentElement.dataset.speakers).toBe("names");
	});
});

describe("character cards", () => {
	test("close once the page scrolls", async () => {
		document.body.innerHTML = `<div style="block-size: 4000px"></div><div id="who-gregory" popover="auto" class="who-card">Gregory</div>`;
		runScript();
		let card = document.getElementById("who-gregory") as HTMLElement;
		card.showPopover();
		await nextFrame();
		scrollTo(0, 200);
		await nextFrame();
		expect(card.matches(":popover-open")).toBe(false);
	});
});

describe("the time left in a chapter", () => {
	test("starts from the same reading time the page quotes", async () => {
		document.body.innerHTML = `<div style="block-size: 2000px"></div><div class="chapter-body" style="block-size: 4000px"></div><div class="chapter-bar"><span class="where" data-words="5700">Chapter 1<span class="left"></span></span></div>`;
		runScript();
		document.dispatchEvent(new Event("DOMContentLoaded"));
		await nextFrame();
		expect(document.querySelector(".left")?.textContent).toBe(` · ${readingTime(5700)} left`);
	});
});

describe("the story page's chapter list", () => {
	/** Two parts as the story page renders them, the first open as it ships for every reader. */
	let toc = `<section class="story-toc" data-story="dracaena">
		<details open><summary>First Year</summary><a data-chapter="1" href="#">1</a></details>
		<details><summary>Second Year</summary><a data-chapter="13" href="#">13</a></details>
	</section>`;

	/** Each part's open state after the page's script has run on load. */
	function openParts(): Array<boolean> {
		document.body.innerHTML = toc;
		runScript();
		document.dispatchEvent(new Event("DOMContentLoaded"));
		return [...document.querySelectorAll("details")].map((part) => part.open);
	}

	test("open the part holding the reader's place and close the first", () => {
		localStorage.setItem(
			"stories:place",
			JSON.stringify({ dracaena: { path: "/stories/dracaena/13-x", number: 13, block: null } }),
		);
		expect(openParts()).toEqual([false, true]);
	});

	test("keep the first part open for a reader with no place yet", () => {
		expect(openParts()).toEqual([true, false]);
	});
});
