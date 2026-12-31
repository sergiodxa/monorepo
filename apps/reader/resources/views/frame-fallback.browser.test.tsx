/**
 * Holds the note left by a failed piece of a page to one starting edge: its sentence and the
 * button under it line up, in a browser that lays them out.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { RenderResult } from "remix/component/test";

import { render } from "remix/component/test";
import { afterEach, expect, test } from "vitest";

import FrameFallback from "~/resources/views/frame-fallback";

import "@sdxc/ui/reset.css";
import "~/resources/css/colors.css";
import "@sdxc/ui/theme.css";

let mounted: RenderResult | undefined;

afterEach(() => {
	mounted?.cleanup();
	mounted = undefined;
});

test("starts the sentence and the button on the same edge", () => {
	mounted = render(
		<FrameFallback
			message="This part of the page did not load."
			retryLabel="Reload"
			retryHref="/reading"
		/>,
	);
	let sentence = mounted.container.querySelector('[role="status"] > :first-child');
	let button = mounted.container.querySelector("a");
	if (!sentence || !button) throw new Error("The note is missing a piece");
	let words = document.createRange();
	words.selectNodeContents(sentence);

	expect(
		Math.abs(words.getBoundingClientRect().left - button.getBoundingClientRect().left),
	).toBeLessThanOrEqual(1);
});
