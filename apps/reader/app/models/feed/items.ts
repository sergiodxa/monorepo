/**
 * The items one feed holds: the reads a subscriber is served from, the newest page and the
 * revisions above a cursor, and the digests, writes and retention sweep a poll folds a
 * document in with. Revisions are handed out by the poll and only ever grow.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { and, getTableColumns, getTableName, gt, isNull, lt, lte } from "remix/data-table";

import type { InsertItem, SelectItem } from "~/database/feed-schema";

import { createModel } from "~/app/models/feed/context";
import { items } from "~/database/feed-schema";

/** Bound parameters one SQL storage statement accepts, which is what chunks an insert. */
const MAX_BOUND_PARAMETERS = 100;

/**
 * The window a publishing rate is taken over. A month is long enough that a weekly blog
 * registers at all and short enough that a site which has gone quiet stops being described
 * by what it used to do.
 */
const RATE_WINDOW_DAYS = 30;

/** A stored entry's digest, and whether it is a tombstone a complete feed left behind. */
export interface StoredDigest {
	hash: string;
	removed: boolean;
}

/** The feed's canonical items, which every subscriber copies from. */
export const Items = createModel(items, {
	scopes: {
		/** The items decided after `revision`, which a subscriber's cursor has not reached. */
		after: (query, revision: number) => query.where(gt("revision", revision)),

		/** The items still in the feed, which leaves out the tombstones of a complete one. */
		listed: (query) => query.where(isNull("removed_at")),
	},

	methods: {
		/**
		 * Up to `limit` items above `cursor`, oldest revision first.
		 *
		 * @param cursor - The greatest revision the caller has already ruled on.
		 */
		pageAfter(cursor: number, limit: number): Promise<SelectItem[]> {
			return this.after(cursor).orderBy("revision", "asc").limit(limit).all();
		},

		/**
		 * The `limit` most recently published items still in the feed, ties broken by id so a
		 * page is stable. A tombstone is left out, since a new subscriber has no copy to drop.
		 */
		newest(limit: number): Promise<SelectItem[]> {
			return this.listed().orderBy("published_at", "desc").orderBy("id", "desc").limit(limit).all();
		},

		/**
		 * The digests of the `limit` items decided last, by guid: the single read that lets a
		 * poll compare a whole document in memory, so an unchanged one touches no row.
		 */
		async digests(limit: number): Promise<Map<string, StoredDigest>> {
			let rows = await this.query()
				.select("guid", "content_hash", "removed_at")
				.orderBy("revision", "desc")
				.limit(limit)
				.all();

			return new Map(
				rows.map((row) => [row.guid, { hash: row.content_hash, removed: row.removed_at !== null }]),
			);
		},

		/**
		 * The digest of one stored entry, however old, so a publisher re-serving an entry from
		 * long ago has it recognized. One seek on `UNIQUE (guid)`.
		 */
		async digestOf(guid: string): Promise<StoredDigest | undefined> {
			let [stored] = await this.query()
				.select("content_hash", "removed_at")
				.where({ guid })
				.limit(1)
				.all();

			if (stored === undefined) return undefined;
			return { hash: stored.content_hash, removed: stored.removed_at !== null };
		},

		/**
		 * Writes new items, skipping any guid already held. Deferring to `UNIQUE (guid)` is what
		 * makes two interleaved polls safe: the loser of the race writes nothing. The rows go
		 * in as raw multi-row statements, so they run no callbacks.
		 */
		async insertNew(rows: readonly InsertItem[]): Promise<void> {
			let columns = Object.keys(getTableColumns(items));
			let placeholders = `(${columns.map(() => "?").join(", ")})`;

			for (let chunk of chunked(rows, insertChunkSize())) {
				let values = chunk.flatMap((row) => {
					let record: Record<string, unknown> = row;
					return columns.map((column) => record[column] ?? null);
				});

				await this.db.exec(
					`insert into ${getTableName(items)} (${columns.join(", ")}) values ${chunk
						.map(() => placeholders)
						.join(", ")} on conflict (guid) do nothing`,
					values,
				);
			}
		},

		/**
		 * Writes `changes` onto the one item `key` names, in one statement, leaving `updated_at`
		 * to the caller so it carries the poll's own clock.
		 */
		async rewrite(
			key: { id: string } | { guid: string },
			changes: Partial<SelectItem>,
		): Promise<void> {
			await this.query().where(key).update(changes, { touch: false });
		},

		/**
		 * What the feed publishes, in posts per day over the last month. Measured here, where
		 * every item already is, so the figure is taken once and shared by every subscriber.
		 *
		 * @param now - Epoch milliseconds the window is measured back from.
		 */
		async postsPerDay(now: number): Promise<number> {
			let since = now - RATE_WINDOW_DAYS * 24 * 60 * 60 * 1000;
			let published = await this.listed()
				.where(and(gt("published_at", since), lte("published_at", now)))
				.count();

			return published / RATE_WINDOW_DAYS;
		},

		/**
		 * Drops the items beyond the `keep` decided last, by revision whatever their dates say,
		 * and answers how many went.
		 *
		 * @param head - The feed's head. It is never below the number of items ever written, so
		 * a head inside `keep` settles the sweep without a query.
		 */
		async prune(keep: number, head: number): Promise<number> {
			if (keep > 0 && head <= keep) return 0;

			if (keep <= 0) {
				let all = await this.query().count();
				await this.after(0).delete();
				return all;
			}

			let [cutoff] = await this.query()
				.select("revision")
				.orderBy("revision", "desc")
				.limit(1)
				.offset(keep - 1)
				.all();

			if (cutoff === undefined) return 0;

			/**
			 * Counted before the delete, because a write on SQL storage reports every index entry
			 * it touched as a row.
			 */
			let older = this.query().where(lt("revision", cutoff.revision));
			let dropped = await older.count();
			if (dropped > 0) await older.delete();

			return dropped;
		},
	},
});

/**
 * Rows one insert statement fits, derived from the schema so it follows a new column. A
 * Durable Object statement binds at most {@link MAX_BOUND_PARAMETERS} parameters.
 */
export function insertChunkSize(): number {
	let columns = Object.keys(getTableColumns(items)).length;
	return Math.max(1, Math.floor(MAX_BOUND_PARAMETERS / columns));
}

/**
 * Splits a batch into runs of `size`, the last one holding whatever is left.
 *
 * @param values - The batch to split.
 * @param size - The largest run to produce.
 */
export function chunked<value>(values: readonly value[], size: number): value[][] {
	let chunks: value[][] = [];
	for (let index = 0; index < values.length; index += size) {
		chunks.push(values.slice(index, index + size));
	}
	return chunks;
}

export default Items;
