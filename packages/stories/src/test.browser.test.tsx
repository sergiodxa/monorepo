/**
 * Tests `mountStory` in a real browser: the story gets the width it is given and works when it is
 * pressed, and nothing of it stays for the next test.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "@remix-run/component";

import { on } from "@remix-run/component";
import { expect, test } from "vitest";
import { page } from "vitest/browser";

import { mountStory } from "./test.js";

import type { Stories } from "./index.js";

function Counter(handle: Handle<{ start: number }>) {
	let count = handle.props.start;
	return () => (
		<button
			mix={on("click", () => {
				count += 1;
				void handle.update();
			})}
		>
			{count} items
		</button>
	);
}

const STORIES = { many: () => <Counter start={41} /> } satisfies Stories;

test("shows a story at a width, and it answers a press", async () => {
	let box = mountStory(STORIES.many(), 320);
	expect(box.getBoundingClientRect().width).toBe(320);
	await page.getByRole("button").click();
	await expect.element(page.getByText("42 items")).toBeVisible();
});

test("leaves nothing of the last test's story, and fills the page without a width", () => {
	expect(document.querySelector("button")).toBeNull();
	let box = mountStory(STORIES.many());
	expect(box.getBoundingClientRect().width).toBe(document.body.clientWidth);
});
