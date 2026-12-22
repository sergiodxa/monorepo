/**
 * Data-table schema for serialized fiction: stories, their parts and numbered chapters, the
 * characters who speak in them and each chapter's blocks. A chapter's text lives only in its
 * blocks, so the reading page, ebook and feeds all read the same rows.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { TableRow } from "remix/data-table";

import { column as c, table } from "remix/data-table";

import { validateTimestamps } from "./validations/timestamps";

/** How a block is set on the page; `block` is any other Markdown, rendered as written. */
export const BLOCK_KINDS = [
	"paragraph",
	"thought",
	"break",
	"letter",
	"note",
	"article",
	"sign",
	"decree",
	"block",
] as const;

/** A story's metadata; its text is in its chapters. */
export const stories = table({
	name: "stories",
	timestamps: { createdAt: "created_at", updatedAt: "updated_at" },
	columns: {
		id: c.text().primaryKey(),
		/** The story's URL segment under `/stories/`. */
		slug: c.text(),
		title: c.text(),
		/** Markdown shown on the story page, its opening first. */
		summary: c.text(),
		fandom: c.text(),
		rating: c.enum(["general", "teen", "mature", "explicit"]),
		/** JSON arrays of strings. */
		warnings: c.text(),
		characters: c.text(),
		relationships: c.text(),
		tags: c.text(),
		status: c.enum(["ongoing", "complete", "hiatus"]),
		cover_id: c.text().nullable(),
		language: c.text(),
		/** Where the story is also published, such as its Wattpad page. */
		external_url: c.text().nullable(),
		comments: c.enum(["open", "members", "closed"]),
		published_at: c.text().nullable(),
		created_at: c.text(),
		updated_at: c.text(),
	},
	validate({ value }) {
		return validateTimestamps(value, [
			{ name: "created_at", nullable: false },
			{ name: "updated_at", nullable: false },
			{ name: "published_at", nullable: true },
		]);
	},
});

/** A named run of chapters, such as a school year, ordered by `position`. */
export const storyParts = table({
	name: "story_parts",
	columns: {
		id: c.text().primaryKey(),
		story_id: c.text(),
		position: c.integer(),
		title: c.text(),
	},
});

/** A chapter; only `published` chapters with a past `published_at` reach readers. */
export const chapters = table({
	name: "story_chapters",
	timestamps: { createdAt: "created_at", updatedAt: "updated_at" },
	columns: {
		id: c.text().primaryKey(),
		story_id: c.text(),
		part_id: c.text().nullable(),
		/** The chapter's number within the story, unique and gapless as the reader counts. */
		number: c.integer(),
		slug: c.text(),
		title: c.text(),
		note_before: c.text(),
		note_after: c.text(),
		image_id: c.text().nullable(),
		word_count: c.integer(),
		status: c.enum(["draft", "scheduled", "published"]),
		published_at: c.text().nullable(),
		created_at: c.text(),
		updated_at: c.text(),
	},
	validate({ value }) {
		return validateTimestamps(value, [
			{ name: "created_at", nullable: false },
			{ name: "updated_at", nullable: false },
			{ name: "published_at", nullable: true },
		]);
	},
});

/**
 * A character who speaks or writes. Colors are CSS colors unique within the story, one for
 * light pages and one for dark; `hand` names the handwriting their letters are set in.
 */
export const storyCharacters = table({
	name: "story_characters",
	columns: {
		id: c.text().primaryKey(),
		story_id: c.text(),
		/** The name the manuscript's markers use, such as `pansy`. */
		slug: c.text(),
		name: c.text(),
		/** One spoiler-free line under the name on the character's card, such as their house. */
		tagline: c.text(),
		/** Markdown introducing the character, kept free of spoilers past their first scene. */
		bio: c.text(),
		color_light: c.text(),
		color_dark: c.text(),
		hand: c.text().nullable(),
		/** Order in the cast, most present first. */
		position: c.integer(),
		/** The character's profile picture on their card; `null` shows the card without one. */
		image_id: c.text().nullable(),
		/** When the author last confirmed the profile; `null` while it awaits their review. */
		reviewed_at: c.text().nullable(),
	},
});

/** One block of a chapter: a paragraph, a break, or a whole letter, note, article or sign. */
export const chapterBlocks = table({
	name: "story_blocks",
	columns: {
		id: c.text().primaryKey(),
		chapter_id: c.text(),
		position: c.integer(),
		kind: c.enum(BLOCK_KINDS),
		/** Who speaks a paragraph or wrote a letter or note; `null` for narration and thoughts. */
		character_id: c.text().nullable(),
		/** A second speaker saying the paragraph with `character_id`, at the same moment. */
		together_character_id: c.text().nullable(),
		/** An article's paper, such as "Witch Weekly", or a decree's number. */
		label: c.text().nullable(),
		/** The block's Markdown, without the marker that set its kind and voice. */
		markdown: c.text(),
		/** SHA-256 of `markdown`, which keeps an unchanged block's id when a chapter is edited. */
		text_hash: c.text(),
	},
});

/** A cover or chapter image, stored at `key` in the stories bucket. */
export const storyImages = table({
	name: "story_images",
	columns: {
		id: c.text().primaryKey(),
		story_id: c.text(),
		key: c.text(),
		width: c.integer(),
		height: c.integer(),
		alt: c.text(),
		credit: c.text().nullable(),
		created_at: c.text(),
	},
});

/** How many readers reached the end of a chapter, counted once per browser. */
export const storyChapterReads = table({
	name: "story_chapter_reads",
	primaryKey: "chapter_id",
	columns: {
		chapter_id: c.text().primaryKey(),
		reads: c.integer(),
	},
});

/** One reader's kudos for a chapter; the hashes are keyed, so neither names a reader or address. */
export const storyKudos = table({
	name: "story_kudos",
	primaryKey: ["chapter_id", "voter_hash"],
	columns: {
		chapter_id: c.text(),
		voter_hash: c.text(),
		ip_hash: c.text(),
		created_at: c.text(),
		amount: c.integer(),
	},
});

/** A stored story. */
export type SelectStory = TableRow<typeof stories>;
/** A stored part. */
export type SelectStoryPart = TableRow<typeof storyParts>;
/** A stored chapter. */
export type SelectChapter = TableRow<typeof chapters>;
/** A stored character. */
export type SelectStoryCharacter = TableRow<typeof storyCharacters>;
/** A stored block. */
export type SelectChapterBlock = TableRow<typeof chapterBlocks>;
/** A stored image. */
export type SelectStoryImage = TableRow<typeof storyImages>;
/** How a block is set. */
export type BlockKind = (typeof BLOCK_KINDS)[number];
