/**
 * The bookshelf's rules: a book's spine size is fixed by its AniList id, and the dialog says
 * where the author is with it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import type { AniList } from "~/app/services/integrations";

import { readingNote, spineSize } from "~/resources/components/house/bookshelf";

/** A manga entry with every field a test does not care about filled in. */
function entry(overrides: Partial<AniList.Entry>): AniList.Entry {
	return {
		id: 1,
		type: "manga",
		title: "Owari no Seraph",
		cover: null,
		siteUrl: "https://anilist.co/manga/1",
		format: "MANGA",
		year: 2012,
		genres: [],
		episodes: null,
		chapters: null,
		progress: 0,
		score: null,
		status: "CURRENT",
		updatedAt: null,
		completedAt: null,
		...overrides,
	};
}

describe("spineSize", () => {
	test("gives a book the same size every time", () => {
		expect(spineSize(73661)).toEqual(spineSize(73661));
	});

	test("keeps every spine within the shelf's row", () => {
		for (let id = 1; id < 2000; id += 7) {
			let { height, width } = spineSize(id);
			expect(width).toBeGreaterThanOrEqual(1.9);
			expect(width).toBeLessThanOrEqual(3.1);
			expect(height).toBeGreaterThanOrEqual(10.5);
			expect(height).toBeLessThanOrEqual(13);
		}
	});

	test("varies between books", () => {
		let sizes = new Set([1, 2, 3, 4, 5, 6, 7, 8].map((id) => JSON.stringify(spineSize(id))));
		expect(sizes.size).toBeGreaterThan(3);
	});
});

describe("readingNote", () => {
	test("names the chapter reached and the length when known", () => {
		expect(readingNote(entry({ progress: 17, chapters: 87 }))).toBe("Reading chapter 17 of 87");
	});

	test("says a book at chapter 0 was just started", () => {
		expect(readingNote(entry({ progress: 0 }))).toBe("Just started");
	});

	test("says a finished book was finished, with its score", () => {
		expect(readingNote(entry({ status: "COMPLETED", progress: 90, score: 8 }))).toBe(
			"Finished · 8/10",
		);
	});
});
