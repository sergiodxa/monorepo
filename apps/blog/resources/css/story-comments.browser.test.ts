/**
 * Tests the paragraph drawer's layout under the story comments stylesheet: the form ends at the
 * drawer's own padding, which once sat 32px higher because the chapter composer's bottom margin
 * carried into the drawer and left a band of empty space below the form, and the close button's
 * cross sits in its exact center, which a "×" glyph never did.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { afterEach, describe, expect, test } from "vitest";

import STORIES_STYLESHEET from "./stories.css?raw";
import STYLESHEET from "./story-comments.css?raw";

/** A drawer shaped like the one the chapter opens, holding a thread with a short form. */
const DRAWER = `
<dialog class="paragraph-comments">
	<form method="dialog" class="paragraph-comments-close"><button type="submit" aria-label="Close comments"></button></form>
	<div class="paragraph-comments-body">
		<section class="comment-thread">
			<h2>Comments on this paragraph</h2>
			<div class="comment-composer">
				<form class="comment-form"><textarea rows="3"></textarea><p class="comment-hint">Plain text.</p></form>
			</div>
		</section>
	</div>
</dialog>`;

afterEach(() => {
	document.body.innerHTML = "";
	document.head.querySelector("style[data-test]")?.remove();
});

describe("paragraph drawer", () => {
	test("end its form at the drawer's padding", () => {
		let style = document.createElement("style");
		style.dataset.test = "";
		style.textContent = STYLESHEET;
		document.head.appendChild(style);
		document.body.innerHTML = DRAWER;
		let dialog = document.querySelector("dialog")!;
		dialog.showModal();

		let form = dialog.querySelector(".comment-form")!.getBoundingClientRect();
		let drawer = dialog.getBoundingClientRect();
		let padding = Number.parseFloat(getComputedStyle(dialog).paddingBlockEnd);
		expect(drawer.bottom - form.bottom).toBeCloseTo(padding, 0);
	});

	test("center the close button's cross", () => {
		let style = document.createElement("style");
		style.dataset.test = "";
		style.textContent = STYLESHEET;
		document.head.appendChild(style);
		document.body.innerHTML = DRAWER;
		document.querySelector("dialog")!.showModal();

		let button = document.querySelector<HTMLButtonElement>(".paragraph-comments-close button")!;
		let box = getComputedStyle(button);
		let cross = getComputedStyle(button, "::before");
		expect(button.textContent).toBe("");
		expect(box.paddingLeft).toBe(box.paddingRight);
		expect(cross.marginLeft).toBe(cross.marginRight);
		expect(cross.inlineSize).toBe("18px");
	});
});

/** Mounts `html` on a story page under both of its stylesheets. */
function mountOnStory(html: string): void {
	let style = document.createElement("style");
	style.dataset.test = "";
	style.textContent = STORIES_STYLESHEET + STYLESHEET;
	document.head.appendChild(style);
	document.documentElement.classList.add("stories");
	document.body.innerHTML = html;
}

describe("comments on a story page", () => {
	afterEach(() => document.documentElement.classList.remove("stories"));

	test("read the stand-in's link in the button's own color", () => {
		mountOnStory(
			`<div class="comment-form"><a class="comment-shell-post" href="#">Post comment</a></div>
			<div class="comment-buttons"><button type="submit">Post comment</button></div>`,
		);
		let link = getComputedStyle(document.querySelector(".comment-shell-post")!);
		let button = getComputedStyle(document.querySelector(".comment-buttons button")!);
		expect(link.color).toBe(button.color);
		expect(link.backgroundColor).toBe(button.backgroundColor);
	});

	test("break a username too long for a phone", () => {
		mountOnStory(`<div style="inline-size: 300px"><section class="comment-thread"><ol class="comment-list"><li class="comment"><article><header>
			<div class="comment-byline"><strong>Ada</strong><span class="comment-username">@${"reader".repeat(12)}</span></div>
			<form class="comment-like"><button>Like</button></form>
		</header></article></li></ol></section></div>`);
		let username = document.querySelector(".comment-username")!.getBoundingClientRect();
		let thread = document.querySelector(".comment-thread")!.getBoundingClientRect();
		expect(username.right).toBeLessThanOrEqual(thread.right);
	});
});
