/**
 * Tests a line two characters say at once under the stories stylesheet: its quoted words run
 * in diagonal stripes of both voices' colors, and the margin labels it "Dracaena & Theo" on one
 * line, where the two names were once drawn over each other.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { RenderResult } from "remix/component/test";

import { render } from "remix/component/test";
import { afterEach, describe, expect, test } from "vitest";

import type { ChapterBlock } from "~/app/models/chapter-blocks";
import type { StoryCharacter } from "~/app/models/story-characters";

import { StoryBlock } from "~/resources/components/stories/story-block";
import STYLESHEET from "~/resources/css/stories.css?raw";
import { voiceStyles } from "~/resources/views/stories/chapter";

/** What the current test mounted, unmounted after it. */
let mounted: RenderResult | undefined;

/** A speaking character with plain colors and no profile. */
function character(slug: string, color: string): StoryCharacter {
	return {
		id: slug,
		story_id: "story",
		slug,
		name: slug[0]!.toUpperCase() + slug.slice(1),
		tagline: "",
		bio: "",
		color_light: color,
		color_dark: color,
		hand: null,
		position: 0,
		image_id: null,
		reviewed_at: null,
	};
}

const DRACAENA = character("dracaena", "rgb(0, 128, 0)");
const THEO = character("theo", "rgb(0, 0, 255)");

/** A paragraph Dracaena and Theo say together. */
const BLOCK: ChapterBlock = {
	id: "block",
	chapter_id: "chapter",
	position: 0,
	kind: "paragraph",
	character_id: DRACAENA.id,
	together_character_id: THEO.id,
	label: null,
	markdown: "“Yes,” they said together.",
	text_hash: "",
};

afterEach(() => {
	mounted?.cleanup();
	mounted = undefined;
	document.head.querySelectorAll("style[data-test]").forEach((style) => style.remove());
	document.documentElement.className = "";
	delete document.documentElement.dataset.speakers;
});

/** Adds a stylesheet to the page for the current test. */
function addStyle(css: string): void {
	let style = document.createElement("style");
	style.dataset.test = "";
	style.textContent = css;
	document.head.appendChild(style);
}

describe("a line said together", () => {
	test("stripes its words in both colors and names both speakers on one line", () => {
		addStyle(STYLESHEET);
		addStyle(voiceStyles([DRACAENA, THEO]));
		document.documentElement.classList.add("stories");
		document.documentElement.dataset.speakers = "both";
		mounted = render(
			<div class="chapter" style="margin-inline-start: 200px">
				<StoryBlock block={BLOCK} voice={DRACAENA} together={THEO} />
			</div>,
		);

		let words = document.querySelector(".say.together .q")!;
		let stripes = getComputedStyle(words).backgroundImage;
		expect(stripes).toContain("repeating-linear-gradient");
		expect(stripes).toContain("rgb(0, 128, 0)");
		expect(stripes).toContain("rgb(0, 0, 255)");

		let [first, second] = [...document.querySelectorAll(".say .who")].map((name) =>
			name.getBoundingClientRect(),
		);
		expect(getComputedStyle(document.querySelectorAll(".say .who")[1]!).color).toBe(
			"rgb(0, 0, 255)",
		);
		expect(document.querySelector(".say .who-pair")?.textContent).toBe("Dracaena&Theo");
		expect(second!.top).toBe(first!.top);
		expect(second!.left).toBeGreaterThan(first!.right);
	});
});

describe("speaker names without colors", () => {
	test("keep every speaker's words and name in the same colors", () => {
		addStyle(STYLESHEET);
		addStyle(voiceStyles([DRACAENA, THEO]));
		document.documentElement.classList.add("stories");
		document.documentElement.dataset.speakers = "names";
		mounted = render(
			<div class="chapter" style="margin-inline-start: 200px">
				<StoryBlock
					block={{ ...BLOCK, together_character_id: null }}
					voice={DRACAENA}
					together={null}
				/>
				<StoryBlock
					block={{ ...BLOCK, id: "other", character_id: THEO.id, together_character_id: null }}
					voice={THEO}
					together={null}
				/>
				<StoryBlock block={{ ...BLOCK, id: "pair" }} voice={DRACAENA} together={THEO} />
			</div>,
		);

		let page = getComputedStyle(document.querySelector(".chapter")!).color;
		let words = [...document.querySelectorAll(".say .q")].map((said) => getComputedStyle(said));
		expect(words.map((style) => style.color)).toEqual([page, page, page]);
		expect(words.map((style) => style.backgroundImage)).toEqual(["none", "none", "none"]);

		let names = [...document.querySelectorAll(".say .who")].map((name) => getComputedStyle(name));
		expect(names.map((style) => style.display)).not.toContain("none");
		expect(new Set(names.map((style) => style.color)).size).toBe(1);
	});
});
