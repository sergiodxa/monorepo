/**
 * Tests for the AniList integration against an intercepted GraphQL endpoint: what a payload
 * normalizes to, that adult titles never reach a snapshot, and that a refused or malformed
 * answer leaves the previous snapshots exactly as they were.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { MemoryCache } from "@sdxc/cache/memory";
import { isFailure, isSuccess } from "@sdxc/result";
import { http, HttpResponse } from "msw";
import { setupServer } from "msw/node";
import { afterAll, afterEach, beforeAll, describe, expect, test } from "vitest";

import { plainDescription, readAniList, syncAniList } from "~/app/services/integrations/anilist";
import { snapshotKey } from "~/app/services/integrations/snapshot";

/** AniList's endpoint, the one request these tests intercept. */
const ANILIST_URL = "https://graphql.anilist.co";

let server = setupServer();

beforeAll(() => server.listen({ onUnhandledRequest: "error" }));
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

/** A title as AniList answers with it. */
function media(id: number, overrides: Record<string, unknown> = {}) {
	return {
		id,
		title: { romaji: `Romaji ${id}`, english: `English ${id}`, userPreferred: `Title ${id}` },
		coverImage: { large: `https://s4.anilist.co/${id}-l.jpg`, extraLarge: null, color: "#e4a15d" },
		episodes: 12,
		chapters: null,
		siteUrl: `https://anilist.co/anime/${id}`,
		format: "TV",
		seasonYear: 2024,
		startDate: { year: 2024 },
		genres: ["Drama", null],
		isAdult: false,
		...overrides,
	};
}

/** A list entry as AniList answers with it. */
function entry(
	status: string,
	item: ReturnType<typeof media>,
	overrides: Record<string, unknown> = {},
) {
	return {
		status,
		progress: 3,
		score: 0,
		updatedAt: 1764590400,
		completedAt: { year: null, month: null, day: null },
		media: item,
		...overrides,
	};
}

/** A lists payload holding `anime` and `manga` entries, the user id and their favourites. */
function listsPayload(anime: unknown[], manga: unknown[] = []) {
	return {
		data: {
			anime: { hasNextChunk: false, lists: [{ status: "CURRENT", entries: anime }] },
			manga: { hasNextChunk: false, lists: [{ status: "CURRENT", entries: manga }] },
			user: {
				id: 42,
				favourites: {
					anime: { nodes: [media(7), media(8, { isAdult: true })] },
					manga: { nodes: [] },
				},
			},
		},
	};
}

/** An activity payload: one list activity, one of another kind, and one about an adult title. */
function activityPayload() {
	return {
		data: {
			Page: {
				activities: [
					{
						id: 900,
						type: "ANIME_LIST",
						status: "watched episode",
						progress: "3 - 5",
						createdAt: 1764590400,
						siteUrl: "https://anilist.co/activity/900",
						media: media(1),
					},
					{},
					{
						id: 901,
						type: "MANGA_LIST",
						status: "read chapter",
						progress: "10",
						createdAt: 1764590000,
						siteUrl: "https://anilist.co/activity/901",
						media: media(2, { isAdult: true }),
					},
				],
			},
		},
	};
}

/**
 * Answers each AniList request in turn with the next of `answers`, and counts the requests.
 *
 * @param answers The responses, in the order the sync asks.
 */
function answerWith(...answers: Response[]) {
	let calls = { count: 0 };
	server.use(
		http.post(ANILIST_URL, () => {
			let answer = answers[calls.count];
			calls.count += 1;
			return answer ?? HttpResponse.json({ errors: [{ message: "unexpected request" }] });
		}),
	);
	return calls;
}

describe("syncAniList", () => {
	test("normalizes the lists, favourites and activity, leaving adult titles out", async () => {
		answerWith(
			HttpResponse.json(
				listsPayload([
					entry("CURRENT", media(1)),
					entry("CURRENT", media(3, { isAdult: true })),
					entry("COMPLETED", media(4), {
						score: 8.5,
						completedAt: { year: 2025, month: 3, day: 9 },
					}),
				]),
			),
			HttpResponse.json(activityPayload()),
		);

		let cache = new MemoryCache();
		let synced = await syncAniList(cache, "someone");
		expect(isSuccess(synced)).toBe(true);

		let read = await readAniList(cache);
		expect(read?.watching).toEqual([
			{
				id: 1,
				type: "anime",
				title: "Title 1",
				cover: { url: "https://s4.anilist.co/1-l.jpg", color: "#e4a15d" },
				siteUrl: "https://anilist.co/anime/1",
				format: "TV",
				year: 2024,
				genres: ["Drama"],
				episodes: 12,
				chapters: null,
				progress: 3,
				score: null,
				status: "CURRENT",
				updatedAt: "2025-12-01T12:00:00.000Z",
				completedAt: null,
				description: null,
			},
		]);
		expect(read?.completed.map((item) => [item.id, item.score, item.completedAt])).toEqual([
			[4, 8.5, "2025-03-09"],
		]);
		expect(read?.favourites.map((item) => item.id)).toEqual([7]);
		expect(read?.activity).toEqual([
			{
				id: 900,
				type: "anime",
				status: "watched episode",
				progress: "3 - 5",
				createdAt: "2025-12-01T12:00:00.000Z",
				siteUrl: "https://anilist.co/activity/900",
				media: {
					id: 1,
					title: "Title 1",
					cover: { url: "https://s4.anilist.co/1-l.jpg", color: "#e4a15d" },
					siteUrl: "https://anilist.co/anime/1",
				},
			},
		]);
		expect(read?.planning).toEqual([]);
	});

	test("falls back to the English, then the romaji title", async () => {
		answerWith(
			HttpResponse.json(
				listsPayload([
					entry("CURRENT", media(1, { title: { romaji: "R", english: "E", userPreferred: null } })),
					entry(
						"CURRENT",
						media(2, { title: { romaji: "R", english: null, userPreferred: null } }),
					),
				]),
			),
			HttpResponse.json(activityPayload()),
		);

		let cache = new MemoryCache();
		await syncAniList(cache, "someone");

		let read = await readAniList(cache);
		expect(read?.watching.map((item) => item.title)).toEqual(["E", "R"]);
	});

	test("stops at a 429, makes no further request and keeps the stored snapshots", async () => {
		let cache = new MemoryCache();
		answerWith(
			HttpResponse.json(listsPayload([entry("CURRENT", media(1))])),
			HttpResponse.json(activityPayload()),
		);
		await syncAniList(cache, "someone");
		let before = await readAniList(cache);

		let calls = answerWith(
			new HttpResponse(null, { status: 429, headers: { "retry-after": "60" } }),
		);
		let synced = await syncAniList(cache, "someone");

		expect(calls.count).toBe(1);
		expect(isFailure(synced)).toBe(true);
		if (isFailure(synced)) expect(synced.error.message).toContain("429");
		expect(await readAniList(cache)).toEqual(before);
	});

	test("writes nothing when the activity request fails after the lists succeeded", async () => {
		let cache = new MemoryCache();
		answerWith(
			HttpResponse.json(listsPayload([entry("CURRENT", media(1))])),
			new HttpResponse(null, { status: 500 }),
		);

		let synced = await syncAniList(cache, "someone");

		expect(isFailure(synced)).toBe(true);
		expect(await readAniList(cache)).toBeNull();
	});

	test("treats GraphQL errors and malformed payloads as failures", async () => {
		let cache = new MemoryCache();
		answerWith(HttpResponse.json({ errors: [{ message: "Not Found." }], data: null }));
		let refused = await syncAniList(cache, "nobody");
		expect(isFailure(refused)).toBe(true);
		if (isFailure(refused)) expect(refused.error.message).toContain("Not Found.");

		answerWith(HttpResponse.json({ data: { anime: "nope" } }));
		let malformed = await syncAniList(cache, "someone");
		expect(isFailure(malformed)).toBe(true);
		expect(await readAniList(cache)).toBeNull();
	});
});

describe("readAniList", () => {
	test("answers null while no snapshot is stored", async () => {
		expect(await readAniList(new MemoryCache())).toBeNull();
	});

	test("reads a snapshot from another shape version as missing", async () => {
		let cache = new MemoryCache();
		await cache.write(snapshotKey("anilist", "anime-watching"), {
			version: 0,
			syncedAt: "2025-12-01T12:00:00.000Z",
			data: [],
		});

		expect(await readAniList(cache)).toBeNull();
	});
});

describe("plainDescription", () => {
	test("turns AniList's markup into plain paragraphs", () => {
		expect(
			plainDescription(
				"Yuu&#039;s world <i>ended</i>.<br><br>\nNow he fights &amp; survives.<br>\n<br>\n(Source: Viz)",
			),
		).toBe("Yuu's world ended.\n\nNow he fights & survives.\n\n(Source: Viz)");
	});

	test("reads an empty synopsis as none", () => {
		expect(plainDescription(null)).toBeNull();
		expect(plainDescription("<br><br>")).toBeNull();
	});
});
