/**
 * The author's AniList lists, favourites and list activity, read from AniList's public GraphQL
 * API for the configured user name and kept as `CACHE` snapshots. One sync makes two requests,
 * one after the other, so it stays far inside AniList's per-minute budget.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Cache } from "@sdxc/cache";
import type { Result } from "@sdxc/result";
import type { InferOutput } from "remix/data-schema";

import { currentLog } from "@sdxc/logger";
import { failure, isFailure, success } from "@sdxc/result";
import { validate } from "@sdxc/validate";
import { env } from "cloudflare:workers";
import * as s from "remix/data-schema";

import { newestSyncedAt, readSnapshot, writeSnapshot } from "~/app/services/integrations/snapshot";

/** The provider name AniList snapshots and status are keyed under. */
export const ANILIST_PROVIDER = "anilist";

/** AniList's GraphQL endpoint, which public queries reach without a credential. */
const ANILIST_URL = "https://graphql.anilist.co";

/** Recorded when AniList refuses a sync for exceeding its rate limit. */
const RATE_LIMITED_EVENT = "integrations.anilist.rate_limited";

/**
 * How many completed anime a snapshot keeps, most recently updated first: a shelf's worth of
 * spines, where the full list runs to hundreds of titles and would weigh the page down.
 */
const COMPLETED_LIMIT = 60;

/** How many planned titles the watchlist snapshot keeps. */
const PLANNING_LIMIT = 48;

/** The snapshot names AniList data is stored under. */
export const ANILIST_SNAPSHOTS = {
	watching: "anime-watching",
	completed: "anime-completed",
	planning: "anime-planning",
	reading: "manga-reading",
	mangaCompleted: "manga-completed",
	favourites: "favourites",
	activity: "activity",
} as const;

/** The normalized AniList types the room pages render. */
export namespace AniList {
	/** A title's cover, with the accent color AniList picked from it. */
	export interface Cover {
		url: string;
		color: string | null;
	}

	/** Which list a title belongs to. */
	export type MediaType = "anime" | "manga";

	/** One title on one of the author's lists. */
	export interface Entry {
		id: number;
		type: MediaType;
		/** The user-preferred title, falling back to the English and then the romaji one. */
		title: string;
		cover: Cover | null;
		siteUrl: string;
		format: string | null;
		year: number | null;
		genres: string[];
		/** The title's length, `null` while it is airing or publishing with no known end. */
		episodes: number | null;
		chapters: number | null;
		/** Episodes watched or chapters read. */
		progress: number;
		/** The author's score out of 10, `null` when unscored. */
		score: number | null;
		/** AniList's list status, such as `CURRENT` or `COMPLETED`. */
		status: string;
		/**
		 * AniList's synopsis as plain paragraphs split by blank lines; `null` when it has none, and
		 * absent from snapshots written before descriptions were kept.
		 */
		description?: string | null;
		/** The ISO instant the entry last changed. */
		updatedAt: string | null;
		/** The `YYYY-MM-DD` (or coarser) date the author finished it, when recorded. */
		completedAt: string | null;
	}

	/** A favourite title. */
	export interface Favourite {
		id: number;
		type: MediaType;
		title: string;
		cover: Cover | null;
		siteUrl: string;
	}

	/** The title an activity is about. */
	export interface ActivityMedia {
		id: number;
		title: string;
		cover: Cover | null;
		siteUrl: string;
	}

	/**
	 * One list update. `createdAt` is when AniList registered it, which is the only instant it
	 * knows; `progress` is AniList's own text ("3 - 5"), never split into per-episode times.
	 */
	export interface Activity {
		id: number;
		type: MediaType;
		/** What happened, as AniList words it: "watched episode", "completed", "plans to read". */
		status: string;
		progress: string | null;
		/** The ISO instant AniList registered the update. */
		createdAt: string;
		siteUrl: string;
		media: ActivityMedia;
	}

	/** Every AniList snapshot, read together for a page. */
	export interface Snapshots {
		watching: Entry[];
		completed: Entry[];
		planning: Entry[];
		reading: Entry[];
		mangaCompleted: Entry[];
		favourites: Favourite[];
		activity: Activity[];
		/** The ISO instant of the newest snapshot read. */
		syncedAt: string;
	}
}

/**
 * Both lists and the user's favourites in one request; AniList allows several root fields per
 * query, so a sync spends one request where three would do the same.
 */
const LISTS_QUERY = `
	query Lists($user: String) {
		anime: MediaListCollection(userName: $user, type: ANIME, status_in: [CURRENT, COMPLETED, PLANNING], sort: UPDATED_TIME_DESC) {
			hasNextChunk
			lists { status entries { ...Entry } }
		}
		manga: MediaListCollection(userName: $user, type: MANGA, status_in: [CURRENT, COMPLETED], sort: UPDATED_TIME_DESC) {
			hasNextChunk
			lists { status entries { ...Entry } }
		}
		user: User(name: $user) {
			id
			favourites {
				anime(perPage: 25) { nodes { ...Favourite } }
				manga(perPage: 25) { nodes { ...Favourite } }
			}
		}
	}

	fragment Entry on MediaList {
		status progress score(format: POINT_10) updatedAt
		completedAt { year month day }
		media {
			id title { romaji english userPreferred } coverImage { large extraLarge color }
			episodes chapters siteUrl format seasonYear startDate { year } genres isAdult
			description(asHtml: false)
		}
	}

	fragment Favourite on Media {
		id title { romaji english userPreferred } coverImage { large extraLarge color } siteUrl isAdult
	}
`;

/** The user's latest list activity, which needs the user id the lists request answers with. */
const ACTIVITY_QUERY = `
	query Activity($id: Int) {
		Page(perPage: 25) {
			activities(userId: $id, type_in: [ANIME_LIST, MANGA_LIST], sort: ID_DESC) {
				... on ListActivity {
					id type status progress createdAt siteUrl
					media { id title { romaji english userPreferred } coverImage { large extraLarge color } siteUrl isAdult }
				}
			}
		}
	}
`;

/** AniList's title object; any of its spellings may be missing. */
const TITLE_SCHEMA = s.object({
	romaji: s.optional(s.nullable(s.string())),
	english: s.optional(s.nullable(s.string())),
	userPreferred: s.optional(s.nullable(s.string())),
});

/** AniList's cover object. */
const COVER_SCHEMA = s.object({
	large: s.optional(s.nullable(s.string())),
	extraLarge: s.optional(s.nullable(s.string())),
	color: s.optional(s.nullable(s.string())),
});

/** A title as the list entries carry it. */
const MEDIA_SCHEMA = s.object({
	id: s.number(),
	title: TITLE_SCHEMA,
	coverImage: s.optional(s.nullable(COVER_SCHEMA)),
	episodes: s.optional(s.nullable(s.number())),
	chapters: s.optional(s.nullable(s.number())),
	siteUrl: s.string(),
	format: s.optional(s.nullable(s.string())),
	seasonYear: s.optional(s.nullable(s.number())),
	startDate: s.optional(s.nullable(s.object({ year: s.optional(s.nullable(s.number())) }))),
	genres: s.optional(s.nullable(s.array(s.nullable(s.string())))),
	isAdult: s.optional(s.nullable(s.boolean())),
	description: s.optional(s.nullable(s.string())),
});

/** A fuzzy date, where any part may be unknown. */
const FUZZY_DATE_SCHEMA = s.object({
	year: s.optional(s.nullable(s.number())),
	month: s.optional(s.nullable(s.number())),
	day: s.optional(s.nullable(s.number())),
});

/** One entry on a list. */
const ENTRY_SCHEMA = s.object({
	status: s.string(),
	progress: s.optional(s.nullable(s.number())),
	score: s.optional(s.nullable(s.number())),
	updatedAt: s.optional(s.nullable(s.number())),
	completedAt: s.optional(s.nullable(FUZZY_DATE_SCHEMA)),
	media: s.nullable(MEDIA_SCHEMA),
});

/** One list of a collection, such as the CURRENT entries. */
const LIST_SCHEMA = s.object({
	status: s.optional(s.nullable(s.string())),
	entries: s.nullable(s.array(s.nullable(ENTRY_SCHEMA))),
});

/** One list collection; `null` when the user keeps no list of that kind. */
const COLLECTION_SCHEMA = s.nullable(
	s.object({
		hasNextChunk: s.optional(s.nullable(s.boolean())),
		lists: s.nullable(s.array(s.nullable(LIST_SCHEMA))),
	}),
);

/** A favourite title. */
const FAVOURITE_SCHEMA = s.object({
	id: s.number(),
	title: TITLE_SCHEMA,
	coverImage: s.optional(s.nullable(COVER_SCHEMA)),
	siteUrl: s.string(),
	isAdult: s.optional(s.nullable(s.boolean())),
});

/** A favourites connection. */
const FAVOURITES_SCHEMA = s.optional(
	s.nullable(s.object({ nodes: s.nullable(s.array(s.nullable(FAVOURITE_SCHEMA))) })),
);

/** What the lists request answers with. */
const LISTS_RESPONSE_SCHEMA = s.object({
	data: s.object({
		anime: COLLECTION_SCHEMA,
		manga: COLLECTION_SCHEMA,
		user: s.nullable(
			s.object({
				id: s.number(),
				favourites: s.optional(
					s.nullable(s.object({ anime: FAVOURITES_SCHEMA, manga: FAVOURITES_SCHEMA })),
				),
			}),
		),
	}),
});

/**
 * One activity. The query selects fields on list activities only, so any other kind of
 * activity arrives as an empty object, which is why every field is optional here.
 */
const ACTIVITY_SCHEMA = s.object({
	id: s.optional(s.number()),
	type: s.optional(s.nullable(s.string())),
	status: s.optional(s.nullable(s.string())),
	progress: s.optional(s.nullable(s.string())),
	createdAt: s.optional(s.number()),
	siteUrl: s.optional(s.nullable(s.string())),
	media: s.optional(
		s.nullable(
			s.object({
				id: s.number(),
				title: TITLE_SCHEMA,
				coverImage: s.optional(s.nullable(COVER_SCHEMA)),
				siteUrl: s.string(),
				isAdult: s.optional(s.nullable(s.boolean())),
			}),
		),
	),
});

/** What the activity request answers with. */
const ACTIVITY_RESPONSE_SCHEMA = s.object({
	data: s.object({
		Page: s.nullable(s.object({ activities: s.nullable(s.array(s.nullable(ACTIVITY_SCHEMA))) })),
	}),
});

/** What GraphQL reports a refused or partly refused query with. */
const ERRORS_SCHEMA = s.object({
	errors: s.optional(s.nullable(s.array(s.object({ message: s.optional(s.string()) })))),
});

/** A stored cover. */
const STORED_COVER: s.Schema<unknown, AniList.Cover | null> = s.nullable(
	s.object({ url: s.string(), color: s.nullable(s.string()) }),
);

/** A stored media type. */
const STORED_TYPE = s.enum_(["anime", "manga"]);

/** A stored list entry, checked when a page reads it back. */
const STORED_ENTRY: s.Schema<unknown, AniList.Entry> = s.object({
	id: s.number(),
	type: STORED_TYPE,
	title: s.string(),
	cover: STORED_COVER,
	siteUrl: s.string(),
	format: s.nullable(s.string()),
	year: s.nullable(s.number()),
	genres: s.array(s.string()),
	episodes: s.nullable(s.number()),
	chapters: s.nullable(s.number()),
	progress: s.number(),
	score: s.nullable(s.number()),
	status: s.string(),
	updatedAt: s.nullable(s.string()),
	completedAt: s.nullable(s.string()),
	description: s.optional(s.nullable(s.string())),
});

/** A stored favourite. */
const STORED_FAVOURITE: s.Schema<unknown, AniList.Favourite> = s.object({
	id: s.number(),
	type: STORED_TYPE,
	title: s.string(),
	cover: STORED_COVER,
	siteUrl: s.string(),
});

/** A stored activity. */
const STORED_ACTIVITY: s.Schema<unknown, AniList.Activity> = s.object({
	id: s.number(),
	type: STORED_TYPE,
	status: s.string(),
	progress: s.nullable(s.string()),
	createdAt: s.string(),
	siteUrl: s.string(),
	media: s.object({
		id: s.number(),
		title: s.string(),
		cover: STORED_COVER,
		siteUrl: s.string(),
	}),
});

/** Why a sync stopped, and whether AniList's rate limit is the reason. */
export class AniListError extends Error {
	/** True when AniList answered 429, which ends the sync until the next run. */
	readonly rateLimited: boolean;
	/** The `Retry-After` AniList sent with a 429, in seconds, when it sent one. */
	readonly retryAfter: string | null;

	/**
	 * @param message What went wrong.
	 * @param rateLimit The `Retry-After` header of a 429, or `undefined` for any other failure.
	 */
	constructor(message: string, rateLimit?: { retryAfter: string | null }) {
		super(message);
		this.name = "AniListError";
		this.rateLimited = rateLimit !== undefined;
		this.retryAfter = rateLimit?.retryAfter ?? null;
	}
}

/** Everything one sync stores, keyed like {@link ANILIST_SNAPSHOTS}. */
export type AniListData = Omit<AniList.Snapshots, "syncedAt">;

/**
 * The configured AniList user name.
 *
 * @returns The `ANILIST_USER` var, or `null` when it is empty, which turns AniList off.
 */
export function aniListUser(): string | null {
	let user = env.ANILIST_USER?.trim();
	return user ? user : null;
}

/** The title to show: user-preferred first, then English, then romaji. */
function titleOf(title: InferOutput<typeof TITLE_SCHEMA>): string {
	return title.userPreferred ?? title.english ?? title.romaji ?? "";
}

/** The largest cover AniList has, with its accent color, or `null` when it has none. */
function coverOf(cover: InferOutput<typeof COVER_SCHEMA> | null | undefined): AniList.Cover | null {
	let url = cover?.extraLarge ?? cover?.large;
	if (!url) return null;
	return { url, color: cover?.color ?? null };
}

/** A fuzzy date as `YYYY`, `YYYY-MM` or `YYYY-MM-DD`, whichever parts AniList knows. */
function fuzzyDate(date: InferOutput<typeof FUZZY_DATE_SCHEMA> | null | undefined): string | null {
	if (!date?.year) return null;
	let parts = [String(date.year).padStart(4, "0")];
	if (date.month) parts.push(String(date.month).padStart(2, "0"));
	if (date.month && date.day) parts.push(String(date.day).padStart(2, "0"));
	return parts.join("-");
}

/** Seconds since the epoch as an ISO instant. */
function instant(seconds: number): string {
	return new Date(seconds * 1000).toISOString();
}

/** An AniList activity type as the list it belongs to, or `null` for any other kind. */
function mediaTypeOf(type: string | null | undefined): AniList.MediaType | null {
	if (type === "ANIME_LIST") return "anime";
	if (type === "MANGA_LIST") return "manga";
	return null;
}

/**
 * The public entries of one collection, grouped by list status, each list in AniList's order
 * (most recently updated first). Adult titles are left out.
 */
function entriesByStatus(
	collection: InferOutput<typeof COLLECTION_SCHEMA>,
	type: AniList.MediaType,
): Map<string, AniList.Entry[]> {
	let byStatus = new Map<string, AniList.Entry[]>();

	for (let list of collection?.lists ?? []) {
		for (let entry of list?.entries ?? []) {
			if (!entry?.media || entry.media.isAdult) continue;

			let media = entry.media;
			let normalized: AniList.Entry = {
				id: media.id,
				type,
				title: titleOf(media.title),
				cover: coverOf(media.coverImage),
				siteUrl: media.siteUrl,
				format: media.format ?? null,
				year: media.seasonYear ?? media.startDate?.year ?? null,
				genres: (media.genres ?? []).filter((genre) => genre !== null),
				episodes: media.episodes ?? null,
				chapters: media.chapters ?? null,
				progress: entry.progress ?? 0,
				score: entry.score ? entry.score : null,
				status: entry.status,
				updatedAt: entry.updatedAt ? instant(entry.updatedAt) : null,
				completedAt: fuzzyDate(entry.completedAt),
				description: plainDescription(media.description),
			};

			let entries = byStatus.get(entry.status) ?? [];
			entries.push(normalized);
			byStatus.set(entry.status, entries);
		}
	}

	return byStatus;
}

/** The character references AniList's synopses use, by name. */
const NAMED_ENTITIES: Record<string, string> = {
	amp: "&",
	lt: "<",
	gt: ">",
	quot: '"',
	apos: "'",
	nbsp: " ",
	mdash: "—",
	ndash: "–",
	hellip: "…",
};

/**
 * AniList's synopsis as plain text: line breaks kept as paragraphs, every other tag dropped and
 * character references decoded, so the page renders it as text and never as markup.
 *
 * @param raw The `description` AniList returned, which carries `<br>` and inline tags.
 * @returns Paragraphs separated by one blank line, or `null` for an empty synopsis.
 */
export function plainDescription(raw: string | null | undefined): string | null {
	if (!raw) return null;
	let text = raw
		.replace(/<br\s*\/?>/gi, "\n")
		.replace(/<[^>]*>/g, "")
		.replace(/&#(\d+);/g, (_, code: string) => String.fromCodePoint(Number(code)))
		.replace(/&#x([\da-f]+);/gi, (_, code: string) =>
			String.fromCodePoint(Number.parseInt(code, 16)),
		)
		.replace(/&([a-z]+);/gi, (match, name: string) => NAMED_ENTITIES[name.toLowerCase()] ?? match)
		.replace(/[ \t]+\n/g, "\n")
		.replace(/\n{3,}/g, "\n\n")
		.trim();
	return text === "" ? null : text;
}

/** The public favourites of one kind. */
function favouritesOf(
	connection: InferOutput<typeof FAVOURITES_SCHEMA>,
	type: AniList.MediaType,
): AniList.Favourite[] {
	let favourites: AniList.Favourite[] = [];
	for (let node of connection?.nodes ?? []) {
		if (!node || node.isAdult) continue;
		favourites.push({
			id: node.id,
			type,
			title: titleOf(node.title),
			cover: coverOf(node.coverImage),
			siteUrl: node.siteUrl,
		});
	}
	return favourites;
}

/**
 * The lists and favourites a lists payload holds.
 *
 * @param payload The validated lists response.
 * @returns Every list snapshot plus the user id the activity request needs.
 */
export function normalizeLists(payload: InferOutput<typeof LISTS_RESPONSE_SCHEMA>): {
	userId: number | null;
	data: Omit<AniListData, "activity">;
} {
	let anime = entriesByStatus(payload.data.anime, "anime");
	let manga = entriesByStatus(payload.data.manga, "manga");
	let favourites = payload.data.user?.favourites;

	return {
		userId: payload.data.user?.id ?? null,
		data: {
			watching: anime.get("CURRENT") ?? [],
			completed: (anime.get("COMPLETED") ?? []).slice(0, COMPLETED_LIMIT),
			planning: (anime.get("PLANNING") ?? []).slice(0, PLANNING_LIMIT),
			reading: manga.get("CURRENT") ?? [],
			mangaCompleted: manga.get("COMPLETED") ?? [],
			favourites: [
				...favouritesOf(favourites?.anime, "anime"),
				...favouritesOf(favourites?.manga, "manga"),
			],
		},
	};
}

/**
 * The list activities an activity payload holds, newest first. Activities of any other kind,
 * and those about adult titles, are left out.
 *
 * @param payload The validated activity response.
 */
export function normalizeActivity(
	payload: InferOutput<typeof ACTIVITY_RESPONSE_SCHEMA>,
): AniList.Activity[] {
	let activities: AniList.Activity[] = [];

	for (let activity of payload.data.Page?.activities ?? []) {
		let type = mediaTypeOf(activity?.type);
		if (!activity || type === null || activity.id === undefined) continue;
		if (activity.createdAt === undefined || !activity.media || activity.media.isAdult) continue;

		activities.push({
			id: activity.id,
			type,
			status: activity.status ?? "",
			progress: activity.progress ?? null,
			createdAt: instant(activity.createdAt),
			siteUrl: activity.siteUrl ?? activity.media.siteUrl,
			media: {
				id: activity.media.id,
				title: titleOf(activity.media.title),
				cover: coverOf(activity.media.coverImage),
				siteUrl: activity.media.siteUrl,
			},
		});
	}

	return activities;
}

/**
 * Sends one GraphQL query to AniList and validates the answer. A 429 stops with the
 * `Retry-After` AniList sent, and a `200` carrying GraphQL errors is a failure too.
 *
 * @returns The validated payload, or why it could not be read.
 */
async function query<T>(
	document: string,
	variables: Record<string, unknown>,
	schema: s.Schema<unknown, T>,
): Promise<Result<T, AniListError>> {
	let response = await fetch(ANILIST_URL, {
		method: "POST",
		headers: { "content-type": "application/json", accept: "application/json" },
		body: JSON.stringify({ query: document, variables }),
	}).catch(
		(error: unknown) => new AniListError(error instanceof Error ? error.message : String(error)),
	);

	if (response instanceof AniListError) return failure(response);
	if (response.status === 429) {
		let retryAfter = response.headers.get("retry-after");
		return failure(new AniListError("AniList answered 429 Too Many Requests", { retryAfter }));
	}
	if (!response.ok) return failure(new AniListError(`AniList answered ${response.status}`));

	let payload: unknown = await response.json().catch(() => null);
	let errors = s.parseSafe(ERRORS_SCHEMA, payload);
	let messages = errors.success ? (errors.value.errors ?? []) : [];
	if (messages.length > 0) {
		let reasons = messages.map((error) => error.message ?? "an unstated error");
		return failure(new AniListError(`AniList answered with ${reasons.join("; ")}`));
	}

	let parsed = await validate({ payload }, s.object({ payload: schema }));
	if (isFailure(parsed))
		return failure(new AniListError("AniList answered in an unexpected shape"));
	return success(parsed.data.payload);
}

/**
 * Reads every AniList snapshot for `user`: the lists and favourites first, then the activity,
 * one request after the other. The second request is skipped once the first fails.
 *
 * @param user The AniList user name.
 * @returns The normalized data, or why AniList could not be read.
 */
export async function fetchAniList(user: string): Promise<Result<AniListData, AniListError>> {
	let lists = await query(LISTS_QUERY, { user }, LISTS_RESPONSE_SCHEMA);
	if (isFailure(lists)) return lists;

	let { userId, data } = normalizeLists(lists.data);
	if (userId === null) return failure(new AniListError(`AniList has no user named ${user}`));

	let activity = await query(ACTIVITY_QUERY, { id: userId }, ACTIVITY_RESPONSE_SCHEMA);
	if (isFailure(activity)) return activity;

	return success({ ...data, activity: normalizeActivity(activity.data) });
}

/**
 * Reads AniList and replaces every snapshot. A failed read writes nothing, so the pages keep
 * the last good data; a rate limit is logged with AniList's `Retry-After`.
 *
 * @param cache The `CACHE` namespace.
 * @param user The AniList user name.
 * @returns The data now stored, or why nothing was.
 */
export async function syncAniList(cache: Cache, user: string): Promise<Result<AniListData, Error>> {
	let fetched = await fetchAniList(user);
	if (isFailure(fetched)) {
		if (fetched.error.rateLimited) {
			currentLog()?.warn(RATE_LIMITED_EVENT, { retryAfter: fetched.error.retryAfter });
		}
		return fetched;
	}

	let syncedAt = new Date();
	let data = fetched.data;
	let slices: Array<[string, unknown]> = [
		[ANILIST_SNAPSHOTS.watching, data.watching],
		[ANILIST_SNAPSHOTS.completed, data.completed],
		[ANILIST_SNAPSHOTS.planning, data.planning],
		[ANILIST_SNAPSHOTS.reading, data.reading],
		[ANILIST_SNAPSHOTS.mangaCompleted, data.mangaCompleted],
		[ANILIST_SNAPSHOTS.favourites, data.favourites],
		[ANILIST_SNAPSHOTS.activity, data.activity],
	];
	for (let [name, slice] of slices) {
		let written = await writeSnapshot(cache, ANILIST_PROVIDER, name, slice, syncedAt);
		if (isFailure(written)) return written;
	}

	return fetched;
}

/**
 * Every AniList snapshot, for a page.
 *
 * @param cache The `CACHE` namespace.
 * @returns The snapshots, a missing one read as an empty list, or `null` when none is stored.
 */
export async function readAniList(cache: Cache): Promise<AniList.Snapshots | null> {
	let [watching, completed, planning, reading, mangaCompleted, favourites, activity] =
		await Promise.all([
			readSnapshot(cache, ANILIST_PROVIDER, ANILIST_SNAPSHOTS.watching, s.array(STORED_ENTRY)),
			readSnapshot(cache, ANILIST_PROVIDER, ANILIST_SNAPSHOTS.completed, s.array(STORED_ENTRY)),
			readSnapshot(cache, ANILIST_PROVIDER, ANILIST_SNAPSHOTS.planning, s.array(STORED_ENTRY)),
			readSnapshot(cache, ANILIST_PROVIDER, ANILIST_SNAPSHOTS.reading, s.array(STORED_ENTRY)),
			readSnapshot(
				cache,
				ANILIST_PROVIDER,
				ANILIST_SNAPSHOTS.mangaCompleted,
				s.array(STORED_ENTRY),
			),
			readSnapshot(
				cache,
				ANILIST_PROVIDER,
				ANILIST_SNAPSHOTS.favourites,
				s.array(STORED_FAVOURITE),
			),
			readSnapshot(cache, ANILIST_PROVIDER, ANILIST_SNAPSHOTS.activity, s.array(STORED_ACTIVITY)),
		]);

	let syncedAt = newestSyncedAt([
		watching,
		completed,
		planning,
		reading,
		mangaCompleted,
		favourites,
		activity,
	]);
	if (syncedAt === null) return null;

	return {
		watching: watching?.data ?? [],
		completed: completed?.data ?? [],
		planning: planning?.data ?? [],
		reading: reading?.data ?? [],
		mangaCompleted: mangaCompleted?.data ?? [],
		favourites: favourites?.data ?? [],
		activity: activity?.data ?? [],
		syncedAt,
	};
}
