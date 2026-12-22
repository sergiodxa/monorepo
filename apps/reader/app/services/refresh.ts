/**
 * The refresh path: retrieving one feed and folding what came back into that feed's own
 * items. It reaches both tables through the feed's bound models, so the whole thing runs in
 * a plain test against SQLite with no object around it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { createBackoff } from "@sdxc/backoff";
import { Feed, FeedFetchError } from "@sdxc/feed";
import { HTML } from "@sdxc/html";
import { isFailure, unwrap } from "@sdxc/result";
import { TypeID } from "@sdxc/typeid";
import { generateUUID } from "@sdxc/uuid/v7";

import type { FeedModels } from "~/app/models/feed";
import type { StoredDigest } from "~/app/models/feed/items";
import type { InsertItem, SelectFeed, SelectItem } from "~/database/feed-schema";

import { requestSigner } from "~/app/initializers/web-bot-auth";
import { hubTopicFor } from "~/database/feed-schema";

/** The feed row's id, pinned by a `CHECK`, since an object holds exactly one feed. */
export const FEED_ROW_ID = 1;

/**
 * How long one feed's fetch may take. It caps what an unresponsive origin costs the
 * object's single alarm, which has other feeds' subscribers waiting on nothing else.
 */
const DEFAULT_TIMEOUT_MS = 10_000;

/**
 * The first backoff a failing feed waits. Short enough that a feed down for one poll is
 * back within the hour, long enough that a flapping origin is not polled every firing.
 */
const BASE_BACKOFF_MS = 5 * 60 * 1000;

/**
 * The longest a failing feed waits between attempts. A feed whose origin has been gone
 * for days is still retried daily, so it recovers on its own once the origin returns.
 */
const MAX_BACKOFF_MS = 24 * 60 * 60 * 1000;

/** How long a feed waits after its Nth consecutive failure: doubling from the base, up to a day. */
const feedBackoff = createBackoff({ base: BASE_BACKOFF_MS, max: MAX_BACKOFF_MS });

/**
 * Stored entries the classification prefetches, newest decided first. A cache hit rate
 * rather than a correctness boundary: `UNIQUE (guid)` is what guarantees an entry is
 * stored once, and anything this window did not answer for gets an exact point lookup on
 */
export const DIGEST_PREFETCH = 1000;

/**
 * The longest line a stored post keeps under its title. It is what a row actually
 * renders: the timeline draws the summary on the title's own line and clips it, so
 * storing a chapter to display a sentence makes the cost of a row unpredictable for no
 */
export const MAX_SUMMARY_LENGTH = 280;

/** Closes a shortened line, so the passage reads as cut rather than as a stopped sentence. */
const SUMMARY_MARKER = "…";

/**
 * The status behind a failed retrieval. `Feed.fetch` reports an error status and an
 * unreachable origin through one error type and carries the number only in the message,
 * so reading it back here is what fills `last_http_status` — and lets a view say a feed
 */
const HTTP_STATUS_MESSAGE = /^Failed to fetch feed: (\d{3})$/;

/** The columns any success writes, so a feed that answers at all leaves the backoff. */
const CLEARED_FAILURE = {
	last_error: null,
	failure_count: 0,
	next_attempt_at: null,
} satisfies Partial<SelectFeed>;

/**
 * What one poll recorded. Every branch is an outcome rather than a throw: the alarm that
 * drives these must never reject, and a feed that 404s is ordinary news about that feed
 * rather than a failure of the run it happened in.
 */
export interface HubAdvert {
	url: string;
	/** Which of the two places advertised it, since a header outranks a document. */
	source: "header" | "document";
	/**
	 * The string a subscription would be made with, or `null` when the document's own
	 * `rel=self` names another origin and so no subscription should be made at all.
	 */
	topic: string | null;
}

/** The RFC 5005 relation a history walk follows from one document to the next. */
export type HistoryRel = "prev-archive" | "next";

/**
 * Where a walk back through a feed's history starts: the subscription document's
 * `prev-archive` for an archived feed, or its `next` for a paged one.
 */
export interface HistoryStart {
	url: string;
	rel: HistoryRel;
}

export type PollOutcome =
	| {
			status: "ok";
			inserted: number;
			edited: number;
			/** Items a complete feed stopped listing, each now a tombstone at a fresh revision. */
			removed: number;
			head: number;
			/** Where the document's older entries are, or `null` when it points at none. */
			history: HistoryStart | null;
			/** The hub the document just served advertises, absent when it advertises none. */
			hub: HubAdvert | null;
	  }
	/** The origin answered 304, so the stored copy is current and nothing was parsed. */
	| { status: "not_modified" }
	| { status: "http_error"; httpStatus: number; message: string }
	| { status: "network_error"; message: string }
	| { status: "parse_error"; message: string };

/** The fields a reader sees, as a row will hold them. */
export interface Displayable {
	title: string;
	url: string | null;
	summary: string | null;
	author: string | null;
	/** The one media file the entry attaches, and `null` on the entries attaching none. */
	enclosure_url: string | null;
	enclosure_type: string | null;
	enclosure_length: number | null;
}

/** One re-published entry, addressed by the guid that identifies it within the feed. */
interface ItemEdit {
	guid: string;
	changes: Partial<SelectItem>;
}

/** What a parsed document turned into once compared against what is already stored. */
interface Classification {
	inserts: InsertItem[];
	edits: ItemEdit[];
}

/** One item a complete feed stopped listing, addressed by its id, and how its row changes. */
interface ItemRemoval {
	id: string;
	changes: Partial<SelectItem>;
}

/**
 * Retrieves the feed and writes what changed: new items inserted, edited ones updated,
 * and the feed's own validators and failure state stamped either way.
 *
 * @param models - The feed's bound models.
 * @param options - The clock this run reads, and an optional per-fetch deadline.
 * @returns What the poll did, as a value; it resolves however badly the fetch went.
 * @example let outcome = await pollFeed(models, { now: Date.now() });
 */
export async function pollFeed(
	models: FeedModels,
	options: { now: number; timeoutMs?: number },
): Promise<PollOutcome> {
	let now = options.now;
	let feed = await models.feed.current();

	/** Nothing has been subscribed to this object yet, so there is no address to fetch. */
	if (feed === null) return { status: "network_error", message: "This feed has no document yet" };

	try {
		let result = await Feed.fetch(feed.feed_url, {
			etag: feed.etag,
			lastModified: feed.last_modified,
			signal: AbortSignal.timeout(options.timeoutMs ?? DEFAULT_TIMEOUT_MS),
			sign: await requestSigner(),
		});

		if (isFailure(result)) {
			let outcome = classifyFailure(result.error);
			await recordFailure(models, feed, outcome, now);
			return outcome;
		}

		let retrieved = result.data;

		if (retrieved.notModified) {
			unwrap(
				await models.feed.change({
					...carriedValidators(feed, retrieved.etag, retrieved.lastModified),
					last_fetched_at: now,
					last_status: "not_modified",
					last_http_status: 304,
					posts_per_day: await models.items.postsPerDay(now),
					...CLEARED_FAILURE,
					updated_at: now,
				}),
			);

			return { status: "not_modified" };
		}

		let hub = hubAdvertOf(retrieved, feed.feed_url);
		let known = await models.items.digests(DIGEST_PREFETCH);

		/**
		 * Read again after the fetch, because a history walk may have stored a page while the
		 * request was in flight, and a tick it took must never be issued twice.
		 */
		let base = (await models.feed.current())?.head ?? feed.head;
		let { inserts, edits } = await classify(models, retrieved.feed.items, known, base, now);

		let removals = retrieved.feed.complete
			? await removalsFrom(models, retrieved.feed.items, base + inserts.length + edits.length, now)
			: [];

		/**
		 * The head moves by one tick per thing decided, and each tick is used exactly once:
		 * an insert takes one and writes it to both `sequence` and `revision`, an edit or a
		 * removal takes one and writes it to `revision` alone.
		 */
		let head = base + inserts.length + edits.length + removals.length;

		await models.items.insertNew(inserts);

		for (let edit of edits) {
			await models.items.rewrite({ guid: edit.guid }, edit.changes);
		}

		for (let removal of removals) {
			await models.items.rewrite({ id: removal.id }, removal.changes);
		}

		unwrap(
			await models.feed.change({
				...documentMetadata(retrieved.feed),
				...carriedValidators(feed, retrieved.etag, retrieved.lastModified),
				last_fetched_at: now,
				last_status: "ok",
				last_http_status: retrieved.status,
				hub_url: hub?.url ?? null,
				head,
				posts_per_day: await models.items.postsPerDay(now),
				...CLEARED_FAILURE,
				updated_at: now,
			}),
		);

		return {
			status: "ok",
			inserted: inserts.length,
			edited: edits.length,
			removed: removals.length,
			head,
			hub,
			history: historyStartOf(retrieved.feed),
		};
	} catch (error) {
		/**
		 * An unexpected throw is reported as a feed that could not be reached: the caller's
		 * only decision is whether this feed refreshed, and that is what the union says.
		 */
		let outcome = { status: "network_error", message: describe(error) } as const;
		await recordFailure(models, feed, outcome, now).catch(() => undefined);
		return outcome;
	}
}

/**
 * Stores one page of a feed's history: every entry whose guid is not stored yet, each at
 * a fresh tick, and nothing else. An entry already held came from a document at least as
 * recent, which RFC 5005 §4 says wins, so an archive never edits or revives an item.
 *
 * @param models - The feed's bound models.
 * @param entries - The entries of one archive or page document, in document order.
 * @param now - Epoch milliseconds the entries are first seen at.
 * @returns How many items were stored and the head the feed reached.
 * @example let stored = await storeHistory(models, archive.items, Date.now());
 */
export async function storeHistory(
	models: FeedModels,
	entries: readonly Feed.Item[],
	now: number,
): Promise<{ inserted: number; head: number }> {
	let feed = await models.feed.current();
	if (feed === null) return { inserted: 0, head: 0 };

	let inserts: InsertItem[] = [];
	let seen = new Set<string>();
	let tick = feed.head;

	for (let entry of entries) {
		if (seen.has(entry.guid)) continue;
		seen.add(entry.guid);

		if ((await models.items.digestOf(entry.guid)) !== undefined) continue;

		let displayable = displayableOf(entry);
		tick += 1;
		inserts.push(insertRowOf(entry, displayable, await digest(displayable), tick, now));
	}

	if (inserts.length === 0) return { inserted: 0, head: feed.head };

	await models.items.insertNew(inserts);
	unwrap(
		await models.feed.change({
			head: tick,
			posts_per_day: await models.items.postsPerDay(now),
			updated_at: now,
		}),
	);

	return { inserted: inserts.length, head: tick };
}

/**
 * Where the document's older entries are. A complete feed already holds every entry, so it
 * has no history to walk; an archived feed is walked by `prev-archive`, a paged one by `next`.
 *
 * @param document - The subscription document just retrieved.
 */
export function historyStartOf(document: Feed): HistoryStart | null {
	if (document.complete) return null;

	let { prevArchive, next } = document.paging;
	if (prevArchive !== undefined) return { url: prevArchive, rel: "prev-archive" };
	if (next !== undefined) return { url: next, rel: "next" };
	return null;
}

/**
 * The stored items a complete document no longer lists, each handed the next tick. RFC
 * 5005 §2 makes a complete document the whole feed, so an entry missing from it has left
 * the feed; its row stays as a tombstone that subscribers drop their copy for.
 */
async function removalsFrom(
	models: FeedModels,
	entries: readonly Feed.Item[],
	head: number,
	now: number,
): Promise<ItemRemoval[]> {
	let listed = new Set(entries.map((entry) => entry.guid));
	let stored = await models.items.listed().select("id", "guid").all();
	let removals: ItemRemoval[] = [];
	let tick = head;

	for (let row of stored) {
		if (listed.has(row.guid)) continue;

		tick += 1;
		removals.push({ id: row.id, changes: { removed_at: now, revision: tick, updated_at: now } });
	}

	return removals;
}

/**
 * The hub this response advertises, looked for on every poll because a publisher adds one
 * and drops one and the answer held has to be the one their current document gives.
 *
 * @param retrieved - The response and the document it carried.
 * @param feedUrl - The canonical URL this feed is fetched from.
 */
function hubAdvertOf(retrieved: Feed.Fetched, feedUrl: string): HubAdvert | null {
	let subscription = Feed.selectSubscription(retrieved.links, retrieved.feed.links);
	if (subscription === undefined) return null;

	return {
		url: subscription.hub,
		source: subscription.source,
		topic: hubTopicFor(feedUrl, subscription.topic),
	};
}

/** The feed's own description of itself, as the document last carried it. */
function documentMetadata(document: Feed.Data) {
	return {
		title: document.title,
		site_url: document.siteUrl ?? null,
		description: document.description ?? null,
		language: document.language ?? null,
		image_url: document.imageUrl ?? null,
	};
}

/**
 * The validators to store, preferring what this response carried. A 304 is allowed to
 * omit them, and dropping them then would send the next poll without preconditions and
 * spend a whole document on a feed that has not changed.
 */
function carriedValidators(
	feed: SelectFeed,
	etag: string | undefined,
	lastModified: string | undefined,
) {
	return { etag: etag ?? feed.etag, last_modified: lastModified ?? feed.last_modified };
}

/** Reads a thrown value's message, whether or not what threw was an `Error`. */
function describe(error: unknown): string {
	return error instanceof Error ? error.message : String(error);
}

/**
 * Sorts a failed retrieval into the category `last_status` records. A history walk sorts
 * its own failures the same way, so a refused archive and an unreachable one read alike.
 *
 * @param error - What `Feed.fetch` failed with.
 */
export function classifyFailure(
	error: Error,
): Extract<PollOutcome, { status: "http_error" | "network_error" | "parse_error" }> {
	if (!(error instanceof FeedFetchError)) {
		return { status: "parse_error", message: error.message };
	}

	let status = HTTP_STATUS_MESSAGE.exec(error.message)?.[1];
	if (status === undefined) return { status: "network_error", message: error.message };

	return { status: "http_error", httpStatus: Number(status), message: error.message };
}

/** Stamps the feed with why it failed and how long it waits before the next attempt. */
async function recordFailure(
	models: FeedModels,
	feed: SelectFeed,
	outcome: Extract<PollOutcome, { status: "http_error" | "network_error" | "parse_error" }>,
	now: number,
): Promise<void> {
	let failureCount = feed.failure_count + 1;

	unwrap(
		await models.feed.change({
			last_fetched_at: now,
			last_status: outcome.status,
			last_http_status: outcome.status === "http_error" ? outcome.httpStatus : null,
			last_error: outcome.message,
			posts_per_day: await models.items.postsPerDay(now),
			failure_count: failureCount,
			next_attempt_at: feedBackoff.at(failureCount, now),
			updated_at: now,
		}),
	);
}

/**
 * Sorts every parsed entry against what is stored, without writing anything, handing each
 * decision the next tick of the head counter.
 */
async function classify(
	models: FeedModels,
	entries: Feed.Item[],
	known: Map<string, StoredDigest>,
	head: number,
	now: number,
): Promise<Classification> {
	let inserts: InsertItem[] = [];
	let edits: ItemEdit[] = [];
	let tick = head;

	for (let entry of entries) {
		let displayable = displayableOf(entry);
		let hash = await digest(displayable);
		let stored = known.get(entry.guid) ?? (await models.items.digestOf(entry.guid));

		if (stored === undefined) {
			tick += 1;
			inserts.push(insertRowOf(entry, displayable, hash, tick, now));
			continue;
		}

		/** A tombstone listed again is the entry returning to the feed, so it is revived. */
		if (stored.hash === hash && !stored.removed) continue;

		tick += 1;

		/**
		 * `sequence`, `id` and `published_at` are absent by construction: an edit is the same
		 * entry saying something new, so it keeps the place it was discovered at, the key
		 * every subscriber's copy is joined by, and the date their timeline sorts it under.
		 */
		edits.push({
			guid: entry.guid,
			changes: {
				...displayable,
				revision: tick,
				content_hash: hash,
				removed_at: null,
				updated_at: now,
			},
		});
	}

	return { inserts, edits };
}

/**
 * The row a newly discovered entry is stored as, at `tick` in both orders. Every path that
 * inserts an item builds it here, so a polled entry and an archived one are stored alike.
 */
function insertRowOf(
	entry: Feed.Item,
	displayable: Displayable,
	hash: string,
	tick: number,
	now: number,
): InsertItem {
	return {
		id: TypeID.fromUUID("item", generateUUID()).toString(),
		guid: entry.guid,
		sequence: tick,
		revision: tick,
		...displayable,
		published_at: publishedAt(entry, now),
		content_hash: hash,
		created_at: now,
		updated_at: now,
	};
}

/**
 * The fields a reader sees, resolved to what the row will hold. Build every stored item
 * from this, on any path: a publisher who titles nothing still gets something to click on,
 * and a summary past {@link MAX_SUMMARY_LENGTH} is cut here so it is hashed as it is stored.
 *
 * @param entry - One entry of a parsed feed document.
 */
export function displayableOf(entry: Feed.Item): Displayable {
	let media = mediaEnclosureOf(entry);

	return {
		title: entry.title ?? entry.url ?? entry.guid,
		url: entry.url ?? null,
		summary: summaryOf(entry),
		author: entry.author?.name ?? null,
		enclosure_url: media?.url ?? null,
		enclosure_type: media?.type ?? null,
		enclosure_length: media?.length ?? null,
	};
}

/** The prefixes an attachment has to start with to be something a player can open. */
const MEDIA_TYPES = ["audio/", "video/"];

/**
 * The one attachment worth a play button: the first whose type begins with `audio/` or
 * `video/`, and `undefined` for an entry attaching none. At most one, because a podcast
 * item has one episode.
 *
 * @param entry - One entry of a parsed feed document.
 */
function mediaEnclosureOf(entry: Feed.Item): Feed.Enclosure | undefined {
	return entry.enclosures?.find((enclosure) =>
		MEDIA_TYPES.some((prefix) => enclosure.type?.toLowerCase().startsWith(prefix)),
	);
}

/**
 * The line a post is stored with. Most RSS publishes a bare `<description>`, which a feed
 * reports as the body with no summary beside it, so the visible text of that body is what
 * gives those posts a line to read under their title.
 */
function summaryOf(entry: Feed.Item): string | null {
	if (entry.summary !== undefined) return visibleText(entry.summary) ?? shortened(entry.summary);
	if (entry.contentHtml === undefined) return null;
	return visibleText(entry.contentHtml);
}

/**
 * The words a reader sees in `html`, shortened to a summary, or `null` when it holds none or
 * does not parse. A summary is printed as text, so markup a publisher wrote into one is read
 * down to its words here rather than shown as tags.
 */
function visibleText(html: string): string | null {
	let parsed = HTML.parse(html);
	if (isFailure(parsed)) return null;

	let text = parsed.data.text;
	return text.length === 0 ? null : shortened(text);
}

/**
 * Text cut at the last whole word inside {@link MAX_SUMMARY_LENGTH}, closed so it reads as
 * shortened. Text already inside the length is returned as it came.
 */
function shortened(text: string): string {
	if (text.length <= MAX_SUMMARY_LENGTH) return text;

	/** The marker counts toward the cap, so what is stored never exceeds what was declared. */
	let cut = text.slice(0, MAX_SUMMARY_LENGTH - SUMMARY_MARKER.length);
	let lastSpace = cut.lastIndexOf(" ");

	return `${(lastSpace > 0 ? cut.slice(0, lastSpace) : cut).trimEnd()}${SUMMARY_MARKER}`;
}

/**
 * When a post was published, falling back to `now` so the column a timeline sorts on is
 * total. Call it for an entry being inserted: a stored post keeps the date it was written
 * with, so a feed that jitters its dates re-dates nothing.
 *
 * @param entry - One entry of a parsed feed document.
 * @param now - Epoch milliseconds the entry is first seen at.
 */
export function publishedAt(entry: Feed.Item, now: number): number {
	let published = entry.publishedAt?.getTime();
	return published === undefined || Number.isNaN(published) ? now : published;
}

/**
 * The digest that tells an edited post from an unchanged one, which is what `content_hash`
 * holds. Take it over a {@link displayableOf} projection on every path that writes an item,
 * so the first poll after a subscription reads every item it already stored as unchanged.
 *
 * @param displayable - The fields the row will hold, as {@link displayableOf} resolved them.
 */
export async function digest(displayable: Displayable): Promise<string> {
	let source = JSON.stringify([
		displayable.title,
		displayable.url,
		displayable.summary,
		displayable.author,
	]);

	let hashed = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(source));

	return [...new Uint8Array(hashed)].map((byte) => byte.toString(16).padStart(2, "0")).join("");
}
