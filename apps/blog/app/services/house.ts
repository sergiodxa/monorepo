/**
 * The house as one read: every published post reduced to what a room shows of it, every
 * collection topic with its metadata, and which rooms each post belongs to. Rooms store
 * nothing, so membership is derived here on every read from kinds, `room`, collections and
 * outside references, and a post without any of them still lands in its kind's room.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { BlogModels } from "~/app/models";
import type { Kind } from "~/app/models/kinds";
import type { Notebook } from "~/app/models/notebooks";
import type { Project } from "~/app/models/projects";
import type { SeriesTopic } from "~/app/models/series";
import type { Story } from "~/app/models/stories";
import type { RoomSlug } from "~/config/rooms";

import { topicPath } from "~/app/http/view-models/topic";
import { POST_KINDS } from "~/app/models/kinds";
import { topicIdsOf } from "~/app/models/placement";
import {
	bookmarkLabel,
	isPublishedAt,
	noteTitle,
	normalizeUrl,
	plainText,
	releaseTitle,
	timestampFromPublishedOrCreated,
	tutorialTags,
} from "~/app/models/post-values";
import { ROOM_SLUGS, ROOMS } from "~/config/rooms";
import routes from "~/routes/web";

/** Type contracts of the house read. Type-only, so the runtime stays on the functions. */
export namespace House {
	/** What a room shows of one post, whatever its kind. */
	export interface Post {
		id: string;
		kind: Kind;
		/** A note has no title, so it carries its content shortened. */
		title: string;
		href: string;
		/** Whether `href` leaves the site, as a bookmark's does. */
		external: boolean;
		/** A short plain-text summary: an excerpt, a definition, a note's own words. */
		summary: string;
		/** A note's or TIL's Markdown, which a room may show whole. */
		content?: string;
		tags: Array<string>;
		/** Epoch milliseconds of its publish date, else its creation. */
		timestamp: number;
		/** The room it belongs to first. */
		room: RoomSlug;
		/** Every room that shows it: its own, and those of the collections it is filed in. */
		rooms: Array<RoomSlug>;
		/** The collection topics it is filed in. */
		topicIds: Array<string>;
		/** The notebook separator it is filed behind, when it names one. */
		section?: string;
		/** The outside work it is about. */
		reference?: Reference;
	}

	/** The outside work a post is about, with the context kept beside its id. */
	export interface Reference {
		provider: "anilist" | "apple-music";
		type?: string;
		id?: string;
		title?: string;
		url?: string;
		image?: string;
		episode?: number;
		spoilers: boolean;
	}

	/** A collection topic as rooms shelve it. */
	export type Collection =
		| { type: "notebook"; topic: Notebook; href: string; count: number; room: RoomSlug }
		| { type: "story"; topic: Story; href: string; count: number; room: RoomSlug }
		| { type: "project"; topic: Project; href: string; count: number; room: RoomSlug }
		| { type: "series"; topic: SeriesTopic; href: string; count: number; room: RoomSlug };

	/** Everything the house holds, read once per page. */
	export interface Contents {
		/** Published posts, newest first. */
		posts: Array<Post>;
		collections: Array<Collection>;
	}
}

/**
 * The room a post belongs to first: the room it names, else the room of the provider its
 * reference points into for a note or an article, else its kind's room.
 *
 * @param kind The post's kind.
 * @param named The `room` meta, when set.
 * @param provider The provider of its outside reference, when it has one.
 */
export function primaryRoomOf(
	kind: Kind,
	named: RoomSlug | null | undefined,
	provider?: House.Reference["provider"],
): RoomSlug {
	if (named) return named;
	if (provider === "anilist") return "screening-room";
	if (provider === "apple-music") return "music-room";
	return ROOM_SLUGS.find((slug) => ROOMS[slug].kinds.includes(kind)) ?? "living-room";
}

/**
 * The room a collection is shelved in: an archived project goes to the Attic, every other
 * collection to the room its type belongs to.
 */
export function collectionRoomOf(collection: {
	type: House.Collection["type"];
	archived: boolean;
}): RoomSlug {
	if (collection.type === "project" && collection.archived) return "attic";
	return ROOM_SLUGS.find((slug) => ROOMS[slug].topicTypes.includes(collection.type)) ?? "study";
}

/**
 * Reads the whole house: every published post of every kind with its metadata, and every
 * collection topic. Previews and deleted posts are left out, so a room never shows what a
 * reader cannot open.
 *
 * @param models The invocation's models.
 */
export async function readHouse(models: BlogModels): Promise<House.Contents> {
	let [
		articles,
		tutorials,
		notes,
		tils,
		releases,
		chapters,
		bookmarks,
		glossary,
		notebooks,
		stories,
		projects,
		series,
	] = await Promise.all([
		models.articles.findAll(),
		models.tutorials.findAll(),
		models.notes.findAll(),
		models.tils.findAll(),
		models.releases.findAll({ includePreview: false }),
		models.chapters.findAll(),
		models.likes.findAll(),
		models.glossary.findAll(),
		models.notebooks.query().all(),
		models.stories.query().all(),
		models.projects.query().all(),
		models.series.query().all(),
	]);

	let posts: Array<Omit<House.Post, "rooms">> = [
		...articles.map((row) => ({
			...base(row, "article", row.meta),
			title: row.meta.title,
			href: routes.post.href({ postType: "articles", postSlug: row.meta.slug }),
			summary: row.meta.excerpt ?? plainText(row.meta.content).slice(0, 220),
			reference: referenceOf(row.meta),
		})),
		...tutorials.map((row) => ({
			...base(row, "tutorial", row.meta),
			title: row.meta.title,
			href: routes.post.href({ postType: "tutorials", postSlug: row.meta.slug }),
			summary: row.meta.excerpt,
			tags: tutorialTags(row.meta.tags),
		})),
		...notes.map((row) => ({
			...base(row, "note", row.meta),
			title: noteTitle(row.meta.content),
			href: routes.post.href({ postType: "notes", postSlug: row.meta.slug }),
			summary: plainText(row.meta.content),
			content: row.meta.content,
			reference: referenceOf(row.meta),
		})),
		...tils.map((row) => ({
			...base(row, "til", row.meta),
			title: row.meta.title,
			href: routes.post.href({ postType: "til", postSlug: row.meta.slug }),
			summary: plainText(row.meta.content),
			content: row.meta.content,
			tags: tutorialTags(row.meta.tags),
		})),
		...releases.map((row) => ({
			...base(row, "release", row.meta),
			title: releaseTitle(row.meta),
			href: routes.post.href({ postType: "releases", postSlug: row.meta.slug }),
			summary: row.meta.packages.map((pkg) => pkg.name).join(", "),
		})),
		...chapters.map((row) => ({
			...base(row, "chapter", row.meta),
			title: row.meta.title,
			href: routes.post.href({ postType: "chapters", postSlug: row.meta.slug }),
			summary: plainText(row.meta.content).slice(0, 220),
			topicIds: [...topicIdsOf(row.meta.topics), row.meta.story_id].filter(Boolean),
			reference: referenceOf(row.meta),
		})),
		...bookmarks.map((row) => ({
			...base(row, "bookmark", row.meta),
			title: bookmarkLabel(row.meta),
			href: normalizeUrl(row.meta.url),
			external: true,
			summary: row.meta.description,
		})),
		...glossary.map((row) => ({
			...base(row, "glossary", {}),
			title: row.meta.term,
			href: `${routes.glossary.href()}#${row.meta.slug}`,
			summary: plainText(row.meta.definition),
		})),
	];

	let countOf = (id: string) => posts.filter((post) => post.topicIds.includes(id)).length;
	let shelved: Array<House.Collection> = [
		...notebooks.map((topic) => ({
			type: "notebook" as const,
			topic,
			href: topicPath(topic),
			count: countOf(topic.id),
			room: collectionRoomOf({ type: "notebook", archived: false }),
		})),
		...stories.map((topic) => ({
			type: "story" as const,
			topic,
			href: topicPath(topic),
			count: countOf(topic.id),
			room: collectionRoomOf({ type: "story", archived: false }),
		})),
		...projects.map((topic) => ({
			type: "project" as const,
			topic,
			href: topicPath(topic),
			count: countOf(topic.id),
			room: collectionRoomOf({ type: "project", archived: topic.meta.status === "archived" }),
		})),
		...series.map((topic) => ({
			type: "series" as const,
			topic,
			href: topicPath(topic),
			count: countOf(topic.id),
			room: collectionRoomOf({ type: "series", archived: false }),
		})),
	];
	let roomOfCollection = new Map(shelved.map((entry) => [entry.topic.id, entry.room]));

	return {
		posts: posts
			.filter((post) => Number.isFinite(post.timestamp))
			.map((post) => ({
				...post,
				rooms: [
					...new Set([
						post.room,
						...post.topicIds.flatMap((id) => {
							let room = roomOfCollection.get(id);
							return room === undefined ? [] : [room];
						}),
					]),
				],
			}))
			.sort((a, b) => b.timestamp - a.timestamp),
		collections: shelved,
	};
}

/**
 * The posts a room shows, newest first: those it is the primary room of, and those filed in a
 * collection it shelves.
 *
 * @param house The house as read.
 * @param room The room.
 */
export function postsIn(house: House.Contents, room: RoomSlug): Array<House.Post> {
	return house.posts.filter((post) => post.rooms.includes(room));
}

/** The collections a room shelves, by title. */
export function collectionsIn(house: House.Contents, room: RoomSlug): Array<House.Collection> {
	return house.collections
		.filter((collection) => collection.room === room)
		.sort((a, b) => a.topic.title.localeCompare(b.topic.title));
}

/**
 * Whether a room has anything real to show: a post, a collection, or an outside shelf the
 * caller found populated. A room with nothing answers 404 and stays out of the hallway.
 *
 * @param house The house as read.
 * @param room The room.
 * @param shelves Whether any of the room's outside sources has a snapshot with entries.
 */
export function isRoomOpen(house: House.Contents, room: RoomSlug, shelves = false): boolean {
	return shelves || postsIn(house, room).length > 0 || collectionsIn(house, room).length > 0;
}

/** The fields every post kind's summary starts from: identity, date, room and filing. */
function base(
	row: { id: string; published_at: string | null; created_at: string },
	kind: Kind,
	meta: {
		topics?: string;
		room?: RoomSlug;
		section?: string;
		external_provider?: House.Reference["provider"];
	},
) {
	return {
		id: row.id,
		kind,
		external: false,
		summary: "",
		tags: [] as Array<string>,
		timestamp: isPublishedAt(row.published_at)
			? timestampFromPublishedOrCreated(row)
			: Number.NaN,
		room: primaryRoomOf(kind, meta.room, meta.external_provider),
		topicIds: topicIdsOf(meta.topics),
		section: meta.section?.trim() || undefined,
	};
}

/** A post's outside reference, or nothing when it names no provider. */
function referenceOf(meta: {
	external_provider?: House.Reference["provider"];
	external_type?: string;
	external_id?: string;
	external_title?: string;
	external_url?: string;
	external_image?: string;
	external_episode?: number;
	spoilers: boolean;
}): House.Reference | undefined {
	if (meta.external_provider === undefined) return undefined;
	return {
		provider: meta.external_provider,
		type: meta.external_type,
		id: meta.external_id,
		title: meta.external_title,
		url: meta.external_url,
		image: meta.external_image,
		episode: meta.external_episode,
		spoilers: meta.spoilers,
	};
}

/** The label a room uses for a post's kind, as the registry names it. */
export function kindLabel(kind: Kind): string {
	return POST_KINDS[kind].label;
}
