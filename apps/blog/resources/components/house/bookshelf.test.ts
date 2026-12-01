/**
 * The shelf's rules: a spine's size is fixed by its AniList id and length, and the dialog says
 * where the author is with the title.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import type { AniList } from "~/app/services/integrations";

import { progressNote, spineSize } from "~/resources/components/house/bookshelf";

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

/** The fields `spineSize` reads, for a manga. */
function manga(id: number, chapters: number | null, progress: number) {
	return { id, type: "manga" as const, chapters, episodes: null, progress };
}

describe("spineSize", () => {
	test("gives a book the same size every time", () => {
		let book = { id: 73661, type: "manga" as const, chapters: 140, episodes: null, progress: 31 };
		expect(spineSize(book)).toEqual(spineSize(book));
	});

	test("thickens with the series' length, between the thinnest and thickest spine", () => {
		let oneShot = spineSize(manga(1, 1, 1)).width;
		let short = spineSize(manga(1, 20, 0)).width;
		let long = spineSize(manga(1, 250, 0)).width;
		let endless = spineSize(manga(1, 1100, 0)).width;
		expect(oneShot).toBe(1.9);
		expect(short).toBeGreaterThan(oneShot);
		expect(long).toBeGreaterThan(short);
		expect(endless).toBe(3.4);
	});

	test("measures an ongoing series by the chapters read", () => {
		expect(spineSize(manga(1, null, 98)).width).toBe(spineSize(manga(1, 98, 0)).width);
	});

	test("sizes a case by its episodes and stands every case at one height", () => {
		let movie = spineSize({ id: 3, type: "anime", chapters: null, episodes: 1, progress: 1 });
		let cour = spineSize({ id: 9, type: "anime", chapters: null, episodes: 12, progress: 0 });
		let long = spineSize({ id: 27, type: "anime", chapters: null, episodes: 500, progress: 0 });
		expect(movie.width).toBe(1.9);
		expect(cour.width).toBeGreaterThan(movie.width);
		expect(long.width).toBe(3.4);
		expect(new Set([movie.height, cour.height, long.height]).size).toBe(1);
	});

	test("keeps every spine's height within the shelf's row", () => {
		for (let id = 1; id < 2000; id += 7) {
			let { height } = spineSize(manga(id, null, 0));
			expect(height).toBeGreaterThanOrEqual(10.5);
			expect(height).toBeLessThanOrEqual(13);
		}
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
