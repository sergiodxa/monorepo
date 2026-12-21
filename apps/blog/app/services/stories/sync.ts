/**
 * Brings a manuscript into a story that already has chapters: a chapter whose number exists is
 * updated in place, keeping its status and the ids of the paragraphs it keeps, and a new number
 * comes in as a draft. Chapters the manuscript leaves out stay exactly as they are.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Result } from "@sdxc/result";

import { failure, isFailure, success } from "@sdxc/result";

import type { BlogModels } from "~/app/models";
import type { ManuscriptChapter } from "~/app/services/stories/manuscript";
import type { SelectStory } from "~/database/schema";

import { saveChapterBlocks } from "~/app/services/stories/chapter-text";
import { textHash } from "~/app/services/stories/import";
import { slugify } from "~/app/services/stories/manuscript";

/** What a sync did, chapter numbers by outcome. */
export interface SyncSummary {
	created: Array<number>;
	updated: Array<number>;
	unchanged: Array<number>;
	/** Chapters in the story the manuscript leaves out, left untouched. */
	untouched: Array<number>;
	newCharacters: Array<string>;
}

/** The part with `title`, created after the story's last part when it is new; `parts` maps titles to ids and gains it. */
export async function partFor(
	models: BlogModels,
	storyId: string,
	title: string | null,
	parts: Map<string, string>,
): Promise<Result<string | null, Error>> {
	if (title === null) return success(null);
	let known = parts.get(title);
	if (known !== undefined) return success(known);
	let created = await models.storyParts.create({
		story_id: storyId,
		title,
		position: parts.size,
	});
	if (isFailure(created)) return failure(created.error);
	parts.set(title, created.data.id);
	return success(created.data.id);
}

/**
 * Syncs `manuscript` into `story`, one chapter at a time; a failure stops at that chapter with
 * the ones before it already saved, so running it again finishes the rest.
 *
 * @param models The models of the database to write to.
 * @param story The story the chapters belong to.
 * @param manuscript The chapters read from the manuscript.
 */
export async function syncManuscript(
	models: BlogModels,
	story: SelectStory,
	manuscript: ReadonlyArray<ManuscriptChapter>,
): Promise<Result<SyncSummary, Error>> {
	let summary: SyncSummary = {
		created: [],
		updated: [],
		unchanged: [],
		untouched: [],
		newCharacters: [],
	};
	let parts = new Map(
		(await models.storyParts.inStory(story.id)).map((part) => [part.title, part.id]),
	);
	let existing = new Map(
		(await models.chapters.inStory(story.id)).map((chapter) => [chapter.number, chapter]),
	);
	let numbers = new Set(manuscript.map((chapter) => chapter.number));
	let slugs = new Map(
		(await models.storyCharacters.inStory(story.id)).map((character) => [
			character.id,
			character.slug,
		]),
	);
	let slugOf = (id: string | null) => (id === null ? null : (slugs.get(id) ?? null));
	summary.untouched = [...existing.keys()].filter((number) => !numbers.has(number));

	for (let incoming of manuscript) {
		let partId = await partFor(models, story.id, incoming.part, parts);
		if (isFailure(partId)) return partId;
		let fields = {
			title: incoming.title,
			slug: slugify(incoming.title),
			part_id: partId.data,
		};

		let chapter = existing.get(incoming.number);
		if (chapter === undefined) {
			let now = new Date().toISOString();
			let created = await models.chapters.create({
				...fields,
				story_id: story.id,
				number: incoming.number,
				note_before: "",
				note_after: "",
				image_id: null,
				word_count: 0,
				status: "draft",
				published_at: null,
				created_at: now,
				updated_at: now,
			});
			if (isFailure(created)) return failure(created.error);
			let saved = await saveChapterBlocks(models, created.data, incoming.blocks);
			if (isFailure(saved)) return saved;
			summary.created.push(incoming.number);
			summary.newCharacters.push(...saved.data.newCharacters);
			continue;
		}

		let stored = await models.chapterBlocks.inChapter(chapter.id);
		let hashes = await Promise.all(incoming.blocks.map((block) => textHash(block.markdown)));
		let sameText =
			stored.length === hashes.length &&
			stored.every(
				(block, index) =>
					block.text_hash === hashes[index] &&
					block.kind === incoming.blocks[index]!.kind &&
					block.label === incoming.blocks[index]!.label &&
					slugOf(block.character_id) === incoming.blocks[index]!.voice &&
					slugOf(block.together_character_id) === incoming.blocks[index]!.together,
			);
		let sameFields =
			chapter.title === fields.title &&
			chapter.slug === fields.slug &&
			chapter.part_id === fields.part_id;
		if (sameText && sameFields) {
			summary.unchanged.push(incoming.number);
			continue;
		}

		if (!sameFields) {
			let updated = await models.chapters.update(chapter.id, fields);
			if (isFailure(updated)) return failure(updated.error);
		}
		if (!sameText) {
			let saved = await saveChapterBlocks(models, chapter, incoming.blocks);
			if (isFailure(saved)) return saved;
			summary.newCharacters.push(...saved.data.newCharacters);
		}
		summary.updated.push(incoming.number);
	}

	return success(summary);
}
