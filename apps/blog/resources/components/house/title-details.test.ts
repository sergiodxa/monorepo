/**
 * The title dialog's words: where the author is with a title, and where its details load from.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import type { AniList } from "~/app/services/integrations";

import { progressNote, titleSrc } from "~/resources/components/house/title-details";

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

describe("titleSrc", () => {
	test("points at the title's fragment by medium and AniList id", () => {
		expect(titleSrc({ type: "anime", id: 5114 })).toBe("/frames/anilist/anime/5114");
	});
});

describe("progressNote", () => {
	test("names the chapter reached and the length when known", () => {
		expect(progressNote(entry({ progress: 17, chapters: 87 }))).toBe("Reading chapter 17 of 87");
	});

	test("says a book at chapter 0 was just started", () => {
		expect(progressNote(entry({ progress: 0 }))).toBe("Just started");
	});

	test("says a finished book was finished, with its score", () => {
		expect(progressNote(entry({ status: "COMPLETED", progress: 90, score: 8 }))).toBe(
			"Finished · 8/10",
		);
	});

	test("speaks of episodes for anime and of the watchlist for planned titles", () => {
		let anime = { type: "anime" as const, siteUrl: "https://anilist.co/anime/1" };
		expect(progressNote(entry({ ...anime, progress: 4, episodes: 12 }))).toBe(
			"Watching episode 4 of 12",
		);
		expect(progressNote(entry({ ...anime, status: "COMPLETED", progress: 12, score: 9 }))).toBe(
			"Watched · 9/10",
		);
		expect(progressNote(entry({ ...anime, status: "PLANNING" }))).toBe("On the watchlist");
	});
});
