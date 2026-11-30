/**
 * What Saltbox's readers left behind: comments on its posts, how often each post was read,
 * the recurring column some notes belong to, and the blogs the author reads. Invented like
 * the posts, and kept beside them so every page counts and lists from one record.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { DemoBlogPost } from "~/app/services/demo-blogs";

/** One comment on a post, with the replies threaded under it. */
export interface SaltboxComment {
	/** Unique across the blog, so it doubles as the comment's fragment. */
	id: string;
	author: string;
	/** The commenter's own site, which their name links to. */
	website?: string;
	/** When it was posted, as `YYYY-MM-DDTHH:MM` in the author's time zone. */
	date: string;
	/** One string per paragraph. */
	body: string[];
	/** Written by the blog's author, which the thread marks. */
	byAuthor?: boolean;
	replies?: SaltboxComment[];
}

/** A recurring column: a name, and which issue of it a post is. */
export interface SaltboxColumn {
	name: string;
	issue: number;
}

/** A blog the author reads, for the blogroll. */
export interface SaltboxBlogrollEntry {
	name: string;
	href: string;
	/** A few words on what it covers. */
	about: string;
}

/** The author's name on their own replies. */
const AUTHOR = "Wren Halloran";

/** Every post's comments, keyed by the post's slug, oldest first. */
const COMMENTS: Record<string, SaltboxComment[]> = {
	"backups-you-never-restored": [
		{
			id: "comment-101",
			author: "Marisol Quint",
			website: "https://quint.example",
			date: "2025-11-19T10:42",
			body: [
				"Twenty bytes. We had the same thing, except ours was a gzip of an empty file, so it was a respectable 20 bytes and looked fine in the bucket listing for a year.",
				"The row-count check is the one I'm stealing.",
			],
			replies: [
				{
					id: "comment-102",
					author: AUTHOR,
					date: "2025-11-19T12:05",
					byAuthor: true,
					body: [
						"A respectable 20 bytes is worse, honestly. At least mine was obviously wrong once I looked.",
					],
				},
			],
		},
		{
			id: "comment-103",
			author: "Tobiah Fenn",
			date: "2025-11-20T08:17",
			body: [
				"Do you restore into the same major version as production? We got bitten restoring a 15 dump into 16 for the drill and spent the morning chasing a difference that wasn't in production.",
			],
			replies: [
				{
					id: "comment-104",
					author: AUTHOR,
					date: "2025-11-20T09:30",
					byAuthor: true,
					body: [
						"Same major version, same extensions, pinned in the drill's container. A drill should only be able to fail for the reason you're testing.",
					],
				},
				{
					id: "comment-105",
					author: "Tobiah Fenn",
					date: "2025-11-20T09:52",
					body: ["Pinning the extensions too is a good call. Adding that."],
				},
			],
		},
		{
			id: "comment-106",
			author: "Priya Okonkwo-Bell",
			website: "https://pob.example",
			date: "2025-11-21T19:03",
			body: [
				"The dead man's switch is the part people skip. A backup script that emails you on failure only works if the script runs at all.",
			],
		},
		{
			id: "comment-107",
			author: "Gus",
			date: "2025-11-24T07:40",
			body: [
				"set -euo pipefail should be the first line of every shell script, I'll die on this hill.",
			],
		},
	],
	"pooling-from-the-go-side": [
		{
			id: "comment-201",
			author: "Hollis Varga",
			website: "https://varga.example",
			date: "2026-11-04T14:22",
			body: [
				"SetMaxIdleConns lower than SetMaxOpenConns is the default trap. Ours churned through connections all day and the database spent more time on auth than on queries.",
			],
		},
		{
			id: "comment-202",
			author: "Dagny Ruiz",
			date: "2026-11-05T09:11",
			body: [
				"How does this change with pgbouncer in transaction mode in front? Is it still worth tuning the pool in the app, or do you let pgbouncer own it?",
			],
			replies: [
				{
					id: "comment-203",
					author: AUTHOR,
					date: "2026-11-05T11:48",
					byAuthor: true,
					body: [
						"Still worth it. The app's pool decides how many requests wait in your process instead of piling onto pgbouncer, and that's where you want the queue: where your timeouts and metrics are.",
						"I'd keep the app's max a little under pgbouncer's pool size per instance, and watch WaitCount.",
					],
				},
			],
		},
		{
			id: "comment-204",
			author: "Ines Ferro",
			date: "2026-11-06T22:35",
			body: [
				"db.Stats() in the health endpoint was the most useful five-line change we made all year.",
			],
		},
	],
	"one-boring-vps": [
		{
			id: "comment-301",
			author: "Rafe Albescu",
			date: "2026-07-22T16:09",
			body: [
				"I agree right up until the one boring server's disk dies on a Saturday. What does recovery look like for you, end to end?",
			],
			replies: [
				{
					id: "comment-302",
					author: AUTHOR,
					date: "2026-07-22T18:31",
					byAuthor: true,
					body: [
						"A new server from the same provisioning script, the last nightly restored, and the WAL archive replayed on top. I've timed it at about forty minutes, and I do it twice a year on purpose.",
					],
				},
			],
		},
		{
			id: "comment-303",
			author: "Kit Moreau",
			website: "https://moreau.example",
			date: "2026-07-23T08:44",
			body: [
				"Printed this out for the next architecture meeting where someone proposes three availability zones for an app with forty users.",
			],
		},
	],
	"skip-locked-queue": [
		{
			id: "comment-401",
			author: "Anouk Bergstrom",
			date: "2026-10-14T13:20",
			body: [
				"We've run a job queue like this for four years. The one thing I'd add: an index on the column you order by, or the SELECT gets slow as soon as the table grows a backlog.",
			],
		},
	],
	"what-cancellation-stops": [
		{
			id: "comment-501",
			author: "Lev Szabo",
			date: "2026-04-16T09:58",
			body: [
				"The bit about a cancelled context not stopping a query the driver already sent cleared up a month of confusion on my team. Thank you.",
			],
		},
	],
	"caddy-in-front": [
		{
			id: "comment-601",
			author: "Bea Lindqvist",
			date: "2026-08-20T20:14",
			body: [
				"Followed along on a fresh box and it worked first time, certificates and all. Part three next?",
			],
			replies: [
				{
					id: "comment-602",
					author: AUTHOR,
					date: "2026-08-21T07:55",
					byAuthor: true,
					body: ["Part three is backups, in two weeks. Glad it worked!"],
				},
			],
		},
	],
	"friday-links-42": [
		{
			id: "comment-701",
			author: "Marisol Quint",
			website: "https://quint.example",
			date: "2026-11-27T11:30",
			body: [
				"The pipelines post is from 2014 and I still send it to every new hire. Some things don't need a sequel.",
			],
		},
	],
	"friday-links-41": [
		{
			id: "comment-801",
			author: "Hollis Varga",
			website: "https://varga.example",
			date: "2026-11-13T15:02",
			body: [
				"For the next one: the Postgres docs page on lock monitoring, if you haven't read it lately.",
			],
			replies: [
				{
					id: "comment-802",
					author: AUTHOR,
					date: "2026-11-13T16:40",
					byAuthor: true,
					body: ["Added to the list, thanks."],
				},
			],
		},
	],
};

/** How many times each post has been read, keyed by slug. */
const READS: Record<string, number> = {
	"goroutine-leak": 912,
	"caddy-automatic-https": 388,
	"backups-you-never-restored": 2740,
	"restartsec-saved-my-evening": 1215,
	"structured-logs-with-slog": 1630,
	"explain-analyze-buffers": 845,
	"go-memory-model": 402,
	"what-cancellation-stops": 1984,
	"errgroup-cancels-siblings": 760,
	"write-ahead-log": 655,
	"one-boring-vps": 2213,
	"static-binary-and-systemd": 1408,
	"caddy-in-front": 1122,
	"nightly-postgres-backups": 990,
	"postgres-routine-vacuuming": 311,
	"skip-locked-queue": 1356,
	mvcc: 538,
	"connection-pool": 472,
	"pooling-from-the-go-side": 1061,
	"friday-links-41": 296,
	"friday-links-42": 148,
};

/** The notes that are issues of a recurring column, keyed by slug. */
const COLUMNS: Record<string, SaltboxColumn> = {
	"friday-links-41": { name: "Friday links", issue: 41 },
	"friday-links-42": { name: "Friday links", issue: 42 },
};

/** The blogs the author reads, in the order the blogroll lists them. */
export const BLOGROLL: SaltboxBlogrollEntry[] = [
	{
		name: "Quint on Queues",
		href: "https://quint.example",
		about: "Message brokers and their failure modes",
	},
	{
		name: "Varga Notes",
		href: "https://varga.example",
		about: "Postgres internals, one setting at a time",
	},
	{
		name: "Fieldwork",
		href: "https://pob.example",
		about: "Running small services for nonprofits",
	},
	{
		name: "Moreau Builds",
		href: "https://moreau.example",
		about: "Homelab, ZFS and the occasional rant",
	},
];

/** A post's comments, oldest first; empty for a post nobody commented on. */
export function commentsOf(post: DemoBlogPost): SaltboxComment[] {
	return COMMENTS[post.slug] ?? [];
}

/** How many comments a post has, replies included. */
export function countComments(post: DemoBlogPost): number {
	let count = (comments: SaltboxComment[]): number =>
		comments.reduce((total, comment) => total + 1 + count(comment.replies ?? []), 0);
	return count(commentsOf(post));
}

/** How many times a post has been read; a post missing from the record reads as none. */
export function readsOf(post: DemoBlogPost): number {
	return READS[post.slug] ?? 0;
}

/** The column a post is an issue of, or `null` for a post in none. */
export function columnOf(post: DemoBlogPost): SaltboxColumn | null {
	return COLUMNS[post.slug] ?? null;
}

/**
 * The issue of the same column published just before a post, so an issue can link back to
 * the one before it; `null` for the first issue or a post in no column.
 */
export function previousIssue(posts: DemoBlogPost[], post: DemoBlogPost): DemoBlogPost | null {
	let column = columnOf(post);
	if (column === null) return null;
	return (
		posts.find((other) => {
			let entry = columnOf(other);
			return entry?.name === column.name && entry.issue === column.issue - 1;
		}) ?? null
	);
}

/** The posts read most, most read first, ties broken by the newer post. */
export function mostRead(posts: DemoBlogPost[], count: number): DemoBlogPost[] {
	return [...posts].sort((a, b) => readsOf(b) - readsOf(a)).slice(0, count);
}

/**
 * The newest comments across the blog, replies included, each with the post it was left
 * on, newest first.
 */
export function recentComments(
	posts: DemoBlogPost[],
	count: number,
): Array<{ comment: SaltboxComment; post: DemoBlogPost }> {
	let all: Array<{ comment: SaltboxComment; post: DemoBlogPost }> = [];
	let collect = (post: DemoBlogPost, comments: SaltboxComment[]) => {
		for (let comment of comments) {
			all.push({ comment, post });
			collect(post, comment.replies ?? []);
		}
	};
	for (let post of posts) collect(post, commentsOf(post));
	return all.sort((a, b) => b.comment.date.localeCompare(a.comment.date)).slice(0, count);
}
