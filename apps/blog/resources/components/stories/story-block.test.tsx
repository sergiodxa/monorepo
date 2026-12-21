/**
 * Inline reading for story blocks: only the words inside quotation marks are marked as spoken,
 * across emphasis and with straight quotes, and each paragraph starts outside a quotation.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import type { Piece } from "~/resources/components/stories/story-block";

import {
	blockAnchor,
	COLUMN_WORDS,
	paperClass,
	paragraphsOf,
} from "~/resources/components/stories/story-block";
import { voiceStyles } from "~/resources/views/stories/chapter";

/** The spoken text of pieces, joined. */
function spoken(pieces: ReadonlyArray<Piece>): string {
	return pieces
		.map((piece) => {
			if (piece.kind === "text") return piece.quoted ? piece.value : "";
			return "children" in piece ? spoken(piece.children) : "";
		})
		.join("");
}

describe("paragraphsOf", () => {
	test("marks only the quoted words, marks included", () => {
		let [pieces] = paragraphsOf("“High Inquisitor,” Pansy repeated. “That sounds dreadful.”");
		expect(spoken(pieces!)).toBe("“High Inquisitor,”“That sounds dreadful.”");
	});

	test("carries a quotation across emphasis", () => {
		let [pieces] = paragraphsOf("“I *really* mean it,” she said.");
		expect(spoken(pieces!)).toBe("“I really mean it,”");
	});

	test("reads straight quotes as opening and closing in turn", () => {
		let [pieces] = paragraphsOf('"Yes," he said. "No."');
		expect(spoken(pieces!)).toBe('"Yes,""No."');
	});

	test("starts every paragraph outside a quotation", () => {
		let paragraphs = paragraphsOf("“An open quote\n\nNarration.");
		expect(spoken(paragraphs[1]!)).toBe("");
	});
});

describe("paperClass", () => {
	test("sets a two-line clipping as one block, with no columns or drop cap", () => {
		let clipping = paragraphsOf("*Lucius Malfoy.*\n\nA few lines later: *Crabbe. Goyle. Nott.*");

		expect(paperClass(clipping)).toBe("paper");
	});

	test("sets a full article in columns under a ruled header", () => {
		let sentence = Array.from({ length: COLUMN_WORDS / 3 }, () => "word").join(" ");
		let article = paragraphsOf([sentence, sentence, sentence].join("\n\n"));

		expect(paperClass(article)).toBe("paper long set");
	});
});

describe("blockAnchor", () => {
	test("is a short id that stays the same for one block", () => {
		let id = "019b2b5e-7c1a-7000-8000-0123456789ab";
		expect(blockAnchor(id)).toBe(blockAnchor(id));
		expect(blockAnchor(id)).toMatch(/^p-[0-9a-z]+$/);
	});
});

describe("voiceStyles", () => {
	test("writes a pair of color rules per speaker and drops a color that could escape it", () => {
		let voice = {
			id: "1",
			story_id: "s",
			name: "Pansy",
			tagline: "",
			bio: "",
			hand: null,
			position: 0,
			image_id: null,
			reviewed_at: null,
		};
		let styles = voiceStyles([
			{ ...voice, slug: "pansy", color_light: "#a02472", color_dark: "oklch(0.8 0.1 340)" },
			{ ...voice, slug: "bad", color_light: "red}body{display:none", color_dark: "#fff" },
		]);
		expect(styles).toBe(
			".v-pansy{--v:light-dark(#a02472,oklch(0.8 0.1 340))}" +
				".w-pansy{--w:light-dark(#a02472,oklch(0.8 0.1 340))}",
		);
	});
});
