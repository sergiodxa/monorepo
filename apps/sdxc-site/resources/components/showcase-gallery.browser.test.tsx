/**
 * Reads the showcase gallery's computed styles in a real browser: the count on the chosen filter
 * takes the filter's own colour, and a tile's picture has an edge on a page of its colour.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { render } from "remix/component/test";
import { afterEach, expect, test } from "vitest";

import { STORY_SHOWCASE_COUNTS, STORY_SHOWCASE_ITEMS } from "~/app/test/showcase-stories";
import { ShowcaseFilters, ShowcaseTile } from "~/resources/components/showcase-gallery";

import "@sdxc/ui/reset.css";
import "~/resources/css/colors.css";
import "@sdxc/ui/theme.css";

let cleanups: Array<() => void> = [];

afterEach(() => {
	for (let cleanup of cleanups) cleanup();
	cleanups = [];
	document.body.replaceChildren();
});

test("sets the count of the chosen filter in the colour of its label", () => {
	let { container, cleanup } = render(
		<ShowcaseFilters current="landing" counts={STORY_SHOWCASE_COUNTS} />,
	);
	cleanups.push(cleanup);

	let chosen = container.querySelector('[aria-current="page"]')!;

	expect(getComputedStyle(chosen.querySelector("span")!).color).toBe(
		getComputedStyle(chosen).color,
	);
});

test("draws a hairline around a tile's picture", () => {
	let { container, cleanup } = render(<ShowcaseTile item={STORY_SHOWCASE_ITEMS[0]} />);
	cleanups.push(cleanup);

	let frame = container.querySelector("picture")!.parentElement!;

	expect(getComputedStyle(frame).borderTopWidth).toBe("1px");
	expect(getComputedStyle(frame).borderTopStyle).toBe("solid");
});
