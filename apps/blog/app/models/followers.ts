/**
 * The ActivityPub followers of the blog's actor. Reads and writes answer in the shapes the
 * federation package asks a store for: single-statement writes that can be repeated, and keyset
 * cursors that visit each follower and delivery target once.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Follower, FollowerStore, StorePage } from "@sdxc/activitypub";
import type { BoundModel } from "@sdxc/data-model";
import type { Result } from "@sdxc/result";

import { createModel } from "@sdxc/data-model";
import { decodeCursor, encodeCursor, InvalidCursorError } from "@sdxc/pagination";
import { failure, isFailure, success, wrap } from "@sdxc/result";
import { and, eq, gte, lt, or, rawSql } from "remix/data-table";

import type { SelectActivityPubFollower } from "~/database/schema/activitypub-followers";

import { activityPubFollowers } from "~/database/schema";

/** The keyset `list` pages by: newest follower first, the id breaking a tie. */
const LIST_KEYS = ["created_at", "id"] as const;

/** The keyset `inboxes` pages by: the delivery target itself, which is distinct per page. */
const INBOX_KEYS = ["target"] as const;

export const Followers = createModel(activityPubFollowers, {
	scopes: {
		/** Followers whose Follow was accepted, the only ones listed, counted and delivered to. */
		acceptedBy: (query, actor: string) => query.where({ actor, state: "accepted" }),
	},
	methods: {
		/**
		 * Inserts the follower, or replaces inbox, shared inbox, Follow id and state of the row
		 * already stored for `(actor, id)` in the same statement, keeping when it first followed.
		 */
		async put(follower: Follower): Promise<Result<void, Error>> {
			let now = new Date().toISOString();
			let refreshed = {
				inbox: follower.inbox,
				shared_inbox: follower.sharedInbox,
				follow_id: follower.followId,
				state: follower.state,
				updated_at: now,
			};
			let written = await wrap(() =>
				this.upsert(
					{ actor: follower.actor, id: follower.id, created_at: now, ...refreshed },
					{ update: refreshed },
				),
			);
			if (isFailure(written)) return written;
			if (isFailure(written.data)) return written.data;
			return success(undefined);
		},

		/** The follower in either state, so an Undo of a pending Follow still finds it. */
		async get(actor: string, id: string): Promise<Result<Follower | null, Error>> {
			let row = await wrap(() => this.find({ actor, id }));
			if (isFailure(row)) return row;
			return success(row.data ? toFollower(row.data) : null);
		},

		/** Deleting an absent follower succeeds, so a repeated Undo is harmless. */
		async remove(actor: string, id: string): Promise<Result<void, Error>> {
			let deleted = await wrap(() => this.query().where({ actor, id }).delete());
			if (isFailure(deleted)) return deleted;
			return success(undefined);
		},

		/** Drops every follower, of any local actor and in any state, delivered through `inbox`. */
		async removeInbox(inbox: string): Promise<Result<void, Error>> {
			let deleted = await wrap(() =>
				this.query()
					.where(or(eq("inbox", inbox), eq("shared_inbox", inbox)))
					.delete(),
			);
			if (isFailure(deleted)) return deleted;
			return success(undefined);
		},

		/**
		 * Accepted followers, newest first. `origin` keeps the ids under exactly that scheme, host
		 * and port, so `https://a.com` never matches `https://a.com.evil.net`; an origin that does
		 * not parse matches nobody. A cursor minted by another listing is an `InvalidCursorError`.
		 */
		async list(
			actor: string,
			options: { cursor: string | null; limit: number; origin?: string },
		): Promise<Result<StorePage<Follower>, Error>> {
			let query = this.acceptedBy(actor);

			if (options.origin !== undefined) {
				let origin = originOf(options.origin);
				if (origin === null) return success({ items: [], next: null });
				query = query.where(or(eq("id", origin), under(origin)));
			}

			if (options.cursor !== null) {
				let after = cursorValues(options.cursor, LIST_KEYS);
				if (isFailure(after)) return after;
				let [createdAt = "", id = ""] = after.data;
				query = query.where(
					or(lt("created_at", createdAt), and(eq("created_at", createdAt), lt("id", id))),
				);
			}

			let limit = pageSize(options.limit);
			let result = await wrap(() =>
				query
					.orderBy("created_at", "desc")
					.orderBy("id", "desc")
					.limit(limit + 1)
					.all(),
			);
			if (isFailure(result)) return result;

			let page = result.data.slice(0, limit);
			let last = page.at(-1);
			if (result.data.length <= limit || last === undefined) {
				return success({ items: page.map(toFollower), next: null });
			}

			let next = encodeCursor("after", LIST_KEYS, [last.created_at, last.id]);
			if (isFailure(next)) return next;
			return success({ items: page.map(toFollower), next: next.data });
		},

		/** How many followers were accepted, the `totalItems` the followers collection publishes. */
		async countAccepted(actor: string): Promise<Result<number, Error>> {
			return await wrap(() => this.acceptedBy(actor).count());
		},

		/**
		 * Each accepted follower's delivery target, its shared inbox when it has one, listed once
		 * per URL in ascending order so the cursor is the last target itself.
		 */
		async inboxes(
			actor: string,
			options: { cursor: string | null; limit: number },
		): Promise<Result<StorePage<string>, Error>> {
			let target = `coalesce("shared_inbox", "inbox")`;
			let conditions = [`"actor" = ?`, `"state" = 'accepted'`];
			let values: unknown[] = [actor];

			if (options.cursor !== null) {
				let after = cursorValues(options.cursor, INBOX_KEYS);
				if (isFailure(after)) return after;
				conditions.push(`${target} > ?`);
				values.push(after.data[0]);
			}

			let limit = pageSize(options.limit);
			let result = await wrap(() =>
				this.db.exec(
					rawSql(
						`select distinct ${target} as "target" from "activitypub_followers" where ${conditions.join(" and ")} order by "target" asc limit ?`,
						[...values, limit + 1],
					),
				),
			);
			if (isFailure(result)) return result;

			let targets = (result.data.rows ?? []).map((row) => String(row.target));
			let page = targets.slice(0, limit);
			let last = page.at(-1);
			if (targets.length <= limit || last === undefined) {
				return success({ items: page, next: null });
			}

			let next = encodeCursor("after", INBOX_KEYS, [last]);
			if (isFailure(next)) return next;
			return success({ items: page, next: next.data });
		},
	},
});

export default Followers;

/**
 * The bound model as the store a federation takes.
 *
 * @param followers The invocation's followers, `ctx.models.followers`.
 */
export function followerStore(followers: BoundModel<typeof Followers>): FollowerStore {
	return {
		put: (follower) => followers.put(follower),
		get: (actor, id) => followers.get(actor, id),
		remove: (actor, id) => followers.remove(actor, id),
		removeInbox: (inbox) => followers.removeInbox(inbox),
		list: (actor, options) => followers.list(actor, options),
		count: (actor) => followers.countAccepted(actor),
		inboxes: (actor, options) => followers.inboxes(actor, options),
	};
}

/**
 * Ids below `origin`, as the range from its `/` up to `0`, the character right after it. Text
 * compares byte by byte, so the range holds exactly the ids that start with `origin/`.
 */
function under(origin: string) {
	return and(gte("id", `${origin}/`), lt("id", `${origin}0`));
}

/** The package's shape of a stored row; the table's CHECK keeps `state` to the two values. */
function toFollower(row: SelectActivityPubFollower): Follower {
	return {
		actor: row.actor,
		id: row.id,
		inbox: row.inbox,
		sharedInbox: row.shared_inbox,
		followId: row.follow_id,
		state: row.state === "pending" ? "pending" : "accepted",
	};
}

/** At least one row per page, so a cursor always advances. */
function pageSize(limit: number): number {
	return Math.max(1, Math.trunc(limit));
}

/** The serialized origin of `value`, or `null` for one that is not an absolute URL. */
function originOf(value: string): string | null {
	let origin = URL.parse(value)?.origin ?? "null";
	return origin === "null" ? null : origin;
}

/**
 * The string values a cursor carries for `keys`, refusing one minted for any other keyset,
 * so a followers cursor handed to `inboxes` fails instead of seeking from a wrong value.
 */
function cursorValues(
	cursor: string,
	keys: ReadonlyArray<string>,
): Result<string[], InvalidCursorError> {
	let decoded = decodeCursor(cursor);
	if (isFailure(decoded)) return decoded;

	let { columns, values } = decoded.data;
	let matches = columns.length === keys.length && columns.every((key, at) => key === keys[at]);
	if (!matches || decoded.data.direction !== "after") {
		return failure(new InvalidCursorError("minted for another listing"));
	}

	let strings = values.filter((value) => typeof value === "string");
	if (strings.length !== keys.length) return failure(new InvalidCursorError("not a text keyset"));
	return success(strings);
}
