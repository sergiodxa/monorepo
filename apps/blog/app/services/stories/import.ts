/**
 * Brings a whole manuscript into a new story at once: its parts, its cast with their colors,
 * and every chapter as a draft with its blocks, in a few statements per table. A story that
 * already has chapters is synced chapter by chapter instead, keeping its paragraph ids.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Result } from "@sdxc/result";

import { failure, success } from "@sdxc/result";
import { generateUUID } from "@sdxc/uuid/v7";
import { inList } from "remix/data-table";

import type { BlogModels } from "~/app/models";
import type { CastMember } from "~/app/services/stories/cast";
import type { ManuscriptChapter } from "~/app/services/stories/manuscript";
import type {
	SelectChapter,
	SelectChapterBlock,
	SelectStory,
	SelectStoryPart,
	SelectStoryCharacter,
} from "~/database/schema";

import { castOf } from "~/app/services/stories/cast";
import { slugify } from "~/app/services/stories/manuscript";
import { chapterBlocks, chapters, storyParts, storyCharacters } from "~/database/schema";

/** What an import wrote, or would write on a dry run. */
export interface ImportSummary {
	parts: Array<string>;
	chapters: number;
	blocks: number;
	words: number;
	cast: Array<CastMember>;
}

/**
 * Every row an import writes, in an order whose references always point at earlier rows:
 * parts and voices first, then chapters, then their blocks.
 */
export interface ImportRows {
	summary: ImportSummary;
	parts: Array<SelectStoryPart>;
	voices: Array<SelectStoryCharacter>;
	chapters: Array<SelectChapter>;
	blocks: Array<SelectChapterBlock>;
}

/** Bound values per multi-row insert, under D1's limit of a hundred. */
const BOUND_VALUES = 99;

/** The hex SHA-256 of a block's Markdown, which keeps its id through later edits. */
export async function textHash(markdown: string): Promise<string> {
	let digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(markdown));
	return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("");
}

/** Splits rows into runs small enough for one insert of rows `columns` wide. */
function chunks<T>(rows: ReadonlyArray<T>, columns: number): Array<Array<T>> {
	let size = Math.max(1, Math.floor(BOUND_VALUES / columns));
	let runs: Array<Array<T>> = [];
	for (let start = 0; start < rows.length; start += size)
		runs.push(rows.slice(start, start + size));
	return runs;
}

/**
 * What importing `manuscript` would write: its parts in order of first appearance, its cast and
 * its totals.
 *
 * @param manuscript The chapters read from the manuscript.
 */
export function summarize(manuscript: ReadonlyArray<ManuscriptChapter>): ImportSummary {
	let parts = [...new Set(manuscript.flatMap((chapter) => (chapter.part ? [chapter.part] : [])))];
	return {
		parts,
		chapters: manuscript.length,
		blocks: manuscript.reduce((sum, chapter) => sum + chapter.blocks.length, 0),
		words: manuscript.reduce((sum, chapter) => sum + chapter.wordCount, 0),
		cast: castOf(manuscript),
	};
}

/**
 * Builds every row importing `manuscript` into the story `storyId` writes, with fresh ids and
 * every chapter a draft, so the same rows can go to any database or into a SQL file.
 *
 * @param storyId The story the rows belong to.
 * @param manuscript The chapters read from the manuscript.
 * @param now The ISO timestamp every chapter is created and updated at.
 */
export async function importRows(
	storyId: string,
	manuscript: ReadonlyArray<ManuscriptChapter>,
	now: string,
): Promise<ImportRows> {
	let summary = summarize(manuscript);
	let partIds = new Map<string, string>();
	let parts = summary.parts.map((title, position) => {
		let id = generateUUID();
		partIds.set(title, id);
		return { id, story_id: storyId, position, title };
	});

	let voiceIds = new Map<string, string>();
	let voices = summary.cast.map((member, position) => {
		let id = generateUUID();
		voiceIds.set(member.slug, id);
		return {
			id,
			story_id: storyId,
			slug: member.slug,
			name: member.name,
			tagline: "",
			bio: "",
			color_light: member.colorLight,
			color_dark: member.colorDark,
			hand: member.hand,
			position,
			image_id: null,
			reviewed_at: null,
		};
	});

	let chapterRows: Array<SelectChapter> = [];
	let blocks: Array<SelectChapterBlock> = [];
	for (let chapter of manuscript) {
		let id = generateUUID();
		chapterRows.push({
			id,
			story_id: storyId,
			part_id: chapter.part ? (partIds.get(chapter.part) ?? null) : null,
			number: chapter.number,
			slug: slugify(chapter.title),
			title: chapter.title,
			note_before: "",
			note_after: "",
			image_id: null,
			word_count: chapter.wordCount,
			status: "draft",
			published_at: null,
			created_at: now,
			updated_at: now,
		});
		for (let [position, block] of chapter.blocks.entries()) {
			blocks.push({
				id: generateUUID(),
				chapter_id: id,
				position,
				kind: block.kind,
				character_id: block.voice ? (voiceIds.get(block.voice) ?? null) : null,
				together_character_id: block.together ? (voiceIds.get(block.together) ?? null) : null,
				label: block.label,
				markdown: block.markdown,
				text_hash: await textHash(block.markdown),
			});
		}
	}

	return { summary, parts, voices, chapters: chapterRows, blocks };
}

/** Removes everything an import wrote for a story, leaving the story as it found it. */
async function undo(models: BlogModels, storyId: string): Promise<void> {
	let written = await models.chapters.query().where({ story_id: storyId }).all();
	let ids = written.map((chapter) => chapter.id);
	for (let run of chunks(ids, 1))
		await models.chapterBlocks.db.query(chapterBlocks).where(inList("chapter_id", run)).delete();
	await models.chapters.db.query(chapters).where({ story_id: storyId }).delete();
	await models.storyParts.db.query(storyParts).where({ story_id: storyId }).delete();
	await models.storyCharacters.db.query(storyCharacters).where({ story_id: storyId }).delete();
}

/** Inserts the rows in reference order, each table in runs that fit one statement. */
async function write(models: BlogModels, rows: ImportRows): Promise<void> {
	for (let run of chunks(rows.parts, 4)) await models.storyParts.db.createMany(storyParts, run);
	for (let run of chunks(rows.voices, 8))
		await models.storyCharacters.db.createMany(storyCharacters, run);
	for (let run of chunks(rows.chapters, 15)) await models.chapters.db.createMany(chapters, run);
	for (let run of chunks(rows.blocks, 8))
		await models.chapterBlocks.db.createMany(chapterBlocks, run);
}

/**
 * Writes a manuscript into a story that has no chapters yet, every chapter as a draft. A
 * failed write removes what the import had written, so a retry starts clean.
 *
 * @param models The models of the database to write to.
 * @param story The story the chapters belong to.
 * @param manuscript The chapters read from the manuscript.
 * @returns What it wrote, or why it wrote nothing.
 */
export async function importManuscript(
	models: BlogModels,
	story: SelectStory,
	manuscript: ReadonlyArray<ManuscriptChapter>,
): Promise<Result<ImportSummary, Error>> {
	if (await models.chapters.existIn(story.id)) {
		return failure(
			new Error(`${story.slug} already has chapters; an import only fills a new story`),
		);
	}

	let rows = await importRows(story.id, manuscript, new Date().toISOString());
	try {
		await write(models, rows);
	} catch (error) {
		await undo(models, story.id);
		return failure(error instanceof Error ? error : new Error(String(error)));
	}

	return success(rows.summary);
}
