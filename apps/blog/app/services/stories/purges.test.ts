/**
 * Tests for the story purges: a text-only save keeps the other chapters cached, a renamed or
 * published chapter retires the story, a draft retires nothing, and comments retire their thread.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import type { Chapter } from "~/app/models/chapters";

import { chapterPurges, commentsTag } from "~/app/services/stories/purges";

/** A published chapter, with `overrides` on top. */
function chapter(overrides: Partial<Chapter> = {}): Chapter {
	return {
		id: "ch-3",
		story_id: "st-1",
		part_id: "pt-1",
		number: 3,
		slug: "slytherin",
		title: "Slytherin",
		note_before: "",
		note_after: "",
		image_id: null,
		word_count: 4585,
		status: "published",
		published_at: "2026-12-01T00:00:00.000Z",
		created_at: "2026-12-01T00:00:00.000Z",
		updated_at: "2026-12-01T00:00:00.000Z",
		...overrides,
	};
}

describe("chapterPurges", () => {
	test("retires one chapter and the story's index when only its text changed", () => {
		let after = chapter({ word_count: 4600, note_before: "Thanks!" });
		expect(chapterPurges("dracaena", chapter(), after)).toEqual([
			"chapter:ch-3",
			"story-index:dracaena",
		]);
	});

	test("retires the whole story when the chapter's title, place or date changed", () => {
		for (let change of [
			{ title: "The Sorting" },
			{ slug: "sorting" },
			{ number: 4 },
			{ part_id: "pt-2" },
			{ published_at: "2026-12-02T00:00:00.000Z" },
		]) {
			expect(chapterPurges("dracaena", chapter(), chapter(change))).toEqual(["story:dracaena"]);
		}
	});

	test("retires the whole story when a chapter is published or taken back", () => {
		let draft = chapter({ status: "draft", published_at: null });
		expect(chapterPurges("dracaena", draft, chapter())).toEqual(["story:dracaena"]);
		expect(chapterPurges("dracaena", chapter(), draft)).toEqual(["story:dracaena"]);
	});

	test("retires nothing for a draft readers have never seen", () => {
		let draft = chapter({ status: "draft", published_at: null });
		expect(chapterPurges("dracaena", draft, { ...draft, word_count: 10 })).toEqual([]);
	});
});

describe("commentsTag", () => {
	test("names the chapter's thread, or the story's for a comment on the story", () => {
		expect(commentsTag({ story_id: "st-1", chapter_id: "ch-3" })).toBe("comments:ch-3");
		expect(commentsTag({ story_id: "st-1", chapter_id: null })).toBe("comments:st-1");
	});
});
