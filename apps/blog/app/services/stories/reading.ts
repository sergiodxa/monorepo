/**
 * What the story pages read: a story with its chapters grouped by part, and one chapter with
 * its blocks, cast and neighbours. Only stories that are published and chapters whose date has
 * come are found, so a draft never reaches a reader by its URL.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { BlogModels } from "~/app/models";
import type { ChapterBlock } from "~/app/models/chapter-blocks";
import type { Chapter } from "~/app/models/chapters";
import type { Story } from "~/app/models/stories";
import type { StoryCharacter } from "~/app/models/story-characters";
import type { StoryImage } from "~/app/models/story-images";
import type { StoryPart } from "~/app/models/story-parts";

import { PUBLIC_PAGE } from "~/app/initializers/cache";

/** A part with the chapters of it a reader can open. */
export interface ReadablePart {
	part: StoryPart | null;
	chapters: Array<Chapter>;
}

/** Everything a story's page shows. */
export interface StoryPage {
	story: Story;
	cover: StoryImage | null;
	parts: Array<ReadablePart>;
	chapters: number;
	words: number;
	/** Each chapter's kudos by chapter id; a chapter with none is missing. */
	kudos: Map<string, number>;
}

/** A character on the story's characters page, with the first chapter out they speak in. */
export interface CastMember {
	character: StoryCharacter;
	first: Pick<Chapter, "number" | "slug" | "title">;
}

/** Everything a story's characters page shows. */
export interface CastPage {
	story: Story;
	/** The characters with a line out, most present first. */
	cast: Array<CastMember>;
	/** Profile pictures by character id; a character without one is absent. */
	portraits: Map<string, StoryImage>;
}

/** Everything a chapter's page shows. */
export interface ChapterPage {
	story: Story;
	chapter: Chapter;
	/** The chapter's wide image, shown under its title. */
	image: StoryImage | null;
	part: StoryPart | null;
	blocks: Array<ChapterBlock>;
	voices: Array<StoryCharacter>;
	/** Profile pictures by character id; a character without one is absent. */
	portraits: Map<string, StoryImage>;
	previous: Chapter | null;
	next: Chapter | null;
	/** How many chapters a reader can open, which places this one in the story. */
	total: number;
	/** Every readable chapter by part, for the chapter list the page opens from its bar. */
	contents: Array<ReadablePart>;
}

/**
 * Chapters in reading order, gathered under the part each run of them belongs to; a run of
 * chapters outside any part becomes a group with `part: null`.
 *
 * @param parts The story's parts.
 * @param chapters The readable chapters, in order.
 */
export function groupByPart(
	parts: ReadonlyArray<StoryPart>,
	chapters: ReadonlyArray<Chapter>,
): Array<ReadablePart> {
	let grouped: Array<ReadablePart> = [];
	for (let chapter of chapters) {
		let last = grouped.at(-1);
		if (last && (last.part?.id ?? null) === chapter.part_id) last.chapters.push(chapter);
		else
			grouped.push({
				part: parts.find((part) => part.id === chapter.part_id) ?? null,
				chapters: [chapter],
			});
	}
	return grouped;
}

/**
 * The image an id names, or `null` when there is none.
 *
 * @param models The request's models.
 * @param id A story's `cover_id` or a chapter's `image_id`.
 */
export async function imageOf(models: BlogModels, id: string | null): Promise<StoryImage | null> {
	return id === null ? null : models.storyImages.find(id);
}

/**
 * The profile pictures of a cast, keyed by character id.
 *
 * @param models The request's models.
 * @param characters The characters whose pictures to load.
 */
export async function portraitsOf(
	models: BlogModels,
	characters: ReadonlyArray<StoryCharacter>,
): Promise<Map<string, StoryImage>> {
	let ids = characters.flatMap((character) => (character.image_id ? [character.image_id] : []));
	let images = await models.storyImages.byId(ids);
	let portraits = new Map<string, StoryImage>();
	for (let character of characters) {
		let image = character.image_id ? images.get(character.image_id) : undefined;
		if (image) portraits.set(character.id, image);
	}
	return portraits;
}

/**
 * A story readers can open, by slug; `null` for a draft or a slug no story has.
 *
 * @param models The request's models.
 * @param slug The story's slug.
 * @param now The moment that decides whether the story is out.
 */
export async function readableStory(models: BlogModels, slug: string, now: string) {
	let story = await models.stories.findBySlug(slug);
	if (story === null || story.published_at === null || story.published_at > now) return null;
	return story;
}

/**
 * The published stories, newest first, each with its readable chapter and word counts.
 *
 * @param models The request's models.
 * @param now The moment that decides which chapters are out.
 */
export async function storyIndex(models: BlogModels, now: string) {
	let stories = await models.stories.visible().all();
	return Promise.all(
		stories.map(async (story) => {
			let [chapters, cover] = await Promise.all([
				models.chapters.readable(story.id, now).all(),
				imageOf(models, story.cover_id),
			]);
			return {
				story,
				cover,
				chapters: chapters.length,
				words: chapters.reduce((sum, chapter) => sum + chapter.word_count, 0),
				updatedAt: chapters.at(-1)?.published_at ?? story.published_at,
			};
		}),
	);
}

/**
 * A story's page: its readable chapters grouped by part in reading order. Parts with no
 * readable chapter are left out.
 *
 * @param models The request's models.
 * @param slug The story's slug.
 * @param now The moment that decides which chapters are out.
 * @returns The page, or `null` when no published story has the slug.
 */
export async function storyPage(
	models: BlogModels,
	slug: string,
	now: string,
): Promise<StoryPage | null> {
	let story = await readableStory(models, slug, now);
	if (story === null) return null;
	let [parts, chapters, cover, kudos] = await Promise.all([
		models.storyParts.inStory(story.id),
		models.chapters.readable(story.id, now).all(),
		imageOf(models, story.cover_id),
		models.storyKudos.inStory(story.id),
	]);

	return {
		story,
		cover,
		kudos,
		parts: groupByPart(parts, chapters),
		chapters: chapters.length,
		words: chapters.reduce((sum, chapter) => sum + chapter.word_count, 0),
	};
}

/**
 * A story's characters page: every character with a line in a chapter out by `now`, most
 * present first, each with the first such chapter, so a character still to come stays unlisted.
 *
 * @param models The request's models.
 * @param slug The story's slug.
 * @param now The moment that decides which chapters are out.
 * @returns The page, or `null` when no published story has the slug.
 */
export async function castPage(
	models: BlogModels,
	slug: string,
	now: string,
): Promise<CastPage | null> {
	let story = await readableStory(models, slug, now);
	if (story === null) return null;
	let [characters, firsts, chapters] = await Promise.all([
		models.storyCharacters.inStory(story.id),
		models.storyCharacters.firstChapters(story.id, now),
		models.chapters.readable(story.id, now).all(),
	]);
	let byNumber = new Map(chapters.map((chapter) => [chapter.number, chapter]));
	let cast = characters.flatMap((character) => {
		let first = byNumber.get(firsts.get(character.id) ?? -1);
		return first ? [{ character, first }] : [];
	});
	let portraits = await portraitsOf(
		models,
		cast.map((member) => member.character),
	);
	return { story, cast, portraits };
}

/**
 * One readable chapter with its blocks, the story's cast and the chapters either side.
 *
 * @param models The request's models.
 * @param slug The story's slug.
 * @param number The chapter's number.
 * @param now The moment that decides which chapters are out.
 * @returns The page, or `null` when the story or chapter is not out.
 */
export async function chapterPage(
	models: BlogModels,
	slug: string,
	number: number,
	now: string,
): Promise<ChapterPage | null> {
	let story = await readableStory(models, slug, now);
	if (story === null) return null;
	let chapters = await models.chapters.readable(story.id, now).all();
	let index = chapters.findIndex((chapter) => chapter.number === number);
	if (index === -1) return null;
	let chapter = chapters[index]!;

	let [blocks, voices, parts, image] = await Promise.all([
		models.chapterBlocks.inChapter(chapter.id),
		models.storyCharacters.inStory(story.id),
		models.storyParts.inStory(story.id),
		imageOf(models, chapter.image_id),
	]);
	let part = parts.find((candidate) => candidate.id === chapter.part_id) ?? null;

	return {
		story,
		chapter,
		image,
		part,
		blocks,
		voices,
		portraits: await portraitsOf(models, voices),
		previous: chapters[index - 1] ?? null,
		next: chapters[index + 1] ?? null,
		total: chapters.length,
		contents: groupByPart(parts, chapters),
	};
}

/**
 * A chapter's page for its author, whatever its status: every chapter of the story counts,
 * drafts included, so the preview places it where it will sit once published.
 *
 * @param models The request's models.
 * @param story The chapter's story, published or not.
 * @param chapterId The chapter to preview.
 */
export async function chapterPreview(
	models: BlogModels,
	story: Story,
	chapterId: string,
): Promise<ChapterPage | null> {
	let chapters = await models.chapters.inStory(story.id);
	let index = chapters.findIndex((chapter) => chapter.id === chapterId);
	if (index === -1) return null;
	let chapter = chapters[index]!;
	let [blocks, voices, parts, image] = await Promise.all([
		models.chapterBlocks.inChapter(chapter.id),
		models.storyCharacters.inStory(story.id),
		models.storyParts.inStory(story.id),
		imageOf(models, chapter.image_id),
	]);
	return {
		story,
		chapter,
		image,
		part: parts.find((candidate) => candidate.id === chapter.part_id) ?? null,
		blocks,
		voices,
		portraits: await portraitsOf(models, voices),
		previous: chapters[index - 1] ?? null,
		next: chapters[index + 1] ?? null,
		total: chapters.length,
		contents: groupByPart(parts, chapters),
	};
}

/**
 * Every published story with its readable chapters, for the sitemap.
 *
 * @param models The request's models.
 * @param now The moment that decides which chapters are out.
 */
export async function storySitemap(models: BlogModels, now: string) {
	let stories = await models.stories.visible().all();
	return Promise.all(
		stories.map(async (story) => {
			let chapters = await models.chapters.readable(story.id, now).all();
			return {
				slug: story.slug,
				updatedAt: chapters.at(-1)?.published_at ?? story.updated_at,
				chapters,
			};
		}),
	);
}

/**
 * The Cache-Control for pages showing these stories: kept until a write purges them, or, while
 * a chapter is scheduled, only until the first one comes out, so it appears on time.
 *
 * @param models The request's models.
 * @param storyIds The stories the page shows.
 * @param now The moment the page is rendered.
 * @param atMost The longest the edge keeps the page, in seconds, for one showing live numbers.
 */
export async function storyCacheControl(
	models: BlogModels,
	storyIds: ReadonlyArray<string>,
	now: Date,
	atMost = Infinity,
): Promise<string> {
	let releases = await Promise.all(
		storyIds.map((id) => models.chapters.nextRelease(id, now.toISOString())),
	);
	let next = releases
		.filter((release) => release !== null)
		.map((release) => Date.parse(release))
		.sort((a, b) => a - b)[0];
	if (next === undefined && atMost === Infinity) return PUBLIC_PAGE;
	let untilNext = next === undefined ? Infinity : Math.ceil((next - now.getTime()) / 1000);
	let seconds = Math.min(atMost, Math.max(60, untilNext));
	return `public, max-age=0, s-maxage=${seconds}, must-revalidate`;
}
