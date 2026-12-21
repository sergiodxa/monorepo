/**
 * Turns a chapter's blocks into the tagged Markdown the author edits, and saves edited Markdown
 * back as blocks. A save keeps the id of every paragraph it leaves alone or only touches up, so
 * comments and reading places pinned to a paragraph survive the edit.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Result } from "@sdxc/result";

import { failure, isFailure, success } from "@sdxc/result";
import { generateUUID } from "@sdxc/uuid/v7";
import { sql } from "remix/data-table";

import type { BlogModels } from "~/app/models";
import type { Chapter } from "~/app/models/chapters";
import type { StoryCharacter } from "~/app/models/story-characters";
import type { ManuscriptBlock } from "~/app/services/stories/manuscript";

import { castColors, HANDS, nameOf } from "~/app/services/stories/cast";
import { textHash } from "~/app/services/stories/import";
import { countWords, readBlocks } from "~/app/services/stories/manuscript";

/** The fields of a stored block that its Markdown is written from. */
export interface StoredBlock {
	id: string;
	kind: string;
	character_id: string | null;
	together_character_id: string | null;
	label: string | null;
	markdown: string;
	text_hash: string;
}

/** What a save changed, for the author's confirmation. */
export interface SavedText {
	kept: number;
	added: number;
	removed: number;
	words: number;
	/** Characters the text names for the first time, created awaiting review. */
	newCharacters: Array<string>;
}

/** How alike two paragraphs must be, from 0 to 1, for an edit to keep the old one's id. */
const SIMILAR_ENOUGH = 0.5;

/**
 * The tagged Markdown of a chapter's blocks, which `readBlocks` reads back into the same blocks.
 *
 * @param blocks The chapter's blocks in reading order.
 * @param characters The story's characters, to write each speaker's slug.
 */
export function chapterMarkdown(
	blocks: ReadonlyArray<StoredBlock>,
	characters: ReadonlyArray<Pick<StoryCharacter, "id" | "slug">>,
): string {
	let slugs = new Map(characters.map((character) => [character.id, character.slug]));
	return blocks
		.map((block) => {
			let slug = block.character_id === null ? null : (slugs.get(block.character_id) ?? null);
			switch (block.kind) {
				case "break":
					return "---";
				case "sign":
					return `{% .sign %}\n${block.markdown}`;
				case "letter":
				case "note":
					return `<${block.kind} from="${slug ?? ""}">\n${block.markdown}\n</${block.kind}>`;
				case "article":
					return `<article paper="${block.label ?? ""}">\n${block.markdown}\n</article>`;
				case "decree":
					return `<decree number="${block.label ?? ""}">\n${block.markdown}\n</decree>`;
				default: {
					if (slug === null) return block.markdown;
					let together =
						block.together_character_id === null
							? null
							: (slugs.get(block.together_character_id) ?? null);
					let speakers = together === null ? `.${slug}` : `.${slug} .${together}`;
					return `{% ${speakers} %}\n${block.markdown}`;
				}
			}
		})
		.join("\n\n");
}

/** A paragraph's words, lowercased, for comparing two versions of it. */
function wordsOf(markdown: string): Array<string> {
	return markdown.toLowerCase().match(/[\p{L}\p{N}’'-]+/gu) ?? [];
}

/** How many words two paragraphs share, as a share of both lengths (Dice), from 0 to 1. */
export function similarity(a: string, b: string): number {
	let left = wordsOf(a);
	let right = wordsOf(b);
	if (left.length === 0 && right.length === 0) return a === b ? 1 : 0;
	let counts = new Map<string, number>();
	for (let word of left) counts.set(word, (counts.get(word) ?? 0) + 1);
	let shared = 0;
	for (let word of right) {
		let left = counts.get(word) ?? 0;
		if (left > 0) {
			shared++;
			counts.set(word, left - 1);
		}
	}
	return (2 * shared) / (left.length + right.length);
}

/**
 * Which old block each new block continues, by position: unchanged paragraphs match by hash in
 * order, then inside each changed run a new paragraph keeps the first unused old one alike
 * enough, so ids never cross and a rewritten paragraph gets a fresh id.
 *
 * @param previous The stored blocks' hashes and text, in order.
 * @param next The edited blocks' hashes and text, in order.
 * @returns For each new block, the index of the old block it continues, or `null`.
 */
export function alignBlocks(
	previous: ReadonlyArray<{ hash: string; markdown: string }>,
	next: ReadonlyArray<{ hash: string; markdown: string }>,
): Array<number | null> {
	let n = previous.length;
	let m = next.length;
	let table = Array.from({ length: n + 1 }, () => new Uint32Array(m + 1));
	for (let i = n - 1; i >= 0; i--)
		for (let j = m - 1; j >= 0; j--)
			table[i]![j] =
				previous[i]!.hash === next[j]!.hash
					? table[i + 1]![j + 1]! + 1
					: Math.max(table[i + 1]![j]!, table[i]![j + 1]!);

	let matches: Array<[number, number]> = [];
	let i = 0;
	let j = 0;
	while (i < n && j < m) {
		if (previous[i]!.hash === next[j]!.hash) {
			matches.push([i, j]);
			i++;
			j++;
		} else if (table[i + 1]![j]! >= table[i]![j + 1]!) i++;
		else j++;
	}
	matches.push([n, m]);

	let result: Array<number | null> = Array.from({ length: m }, () => null);
	let oldStart = 0;
	let newStart = 0;
	for (let [oldEnd, newEnd] of matches) {
		let candidate = oldStart;
		for (let index = newStart; index < newEnd; index++) {
			for (let old = candidate; old < oldEnd; old++) {
				if (similarity(previous[old]!.markdown, next[index]!.markdown) >= SIMILAR_ENOUGH) {
					result[index] = old;
					candidate = old + 1;
					break;
				}
			}
		}
		if (newEnd < m) result[newEnd] = oldEnd;
		oldStart = oldEnd + 1;
		newStart = newEnd + 1;
	}
	return result;
}

/**
 * The story's characters for every speaker the text names, creating each missing one awaiting
 * review with a speech color apart from the cast's.
 */
async function charactersFor(
	models: BlogModels,
	storyId: string,
	slugs: ReadonlyArray<string>,
): Promise<{ bySlug: Map<string, string>; created: Array<string> }> {
	let cast = await models.storyCharacters.inStory(storyId);
	let bySlug = new Map(cast.map((character) => [character.slug, character.id]));
	let missing = [...new Set(slugs)].filter((slug) => !bySlug.has(slug));
	if (missing.length === 0) return { bySlug, created: [] };

	let colors = castColors([...cast.map((character) => character.slug), ...missing]).slice(
		cast.length,
	);
	for (let [index, slug] of missing.entries()) {
		let created = await models.storyCharacters.create({
			story_id: storyId,
			slug,
			name: nameOf(slug),
			tagline: "",
			bio: "",
			color_light: colors[index]!.light,
			color_dark: colors[index]!.dark,
			hand: HANDS[slug] ?? null,
			position: cast.length + index,
			reviewed_at: null,
		});
		if (!isFailure(created)) bySlug.set(slug, created.data.id);
	}
	return { bySlug, created: missing };
}

/**
 * Saves edited Markdown as a chapter's blocks and word count. Unchanged and touched-up
 * paragraphs keep their ids; a removed paragraph's row goes, which moves its comments to the
 * chapter. Text that does not read as a chapter writes nothing.
 *
 * @param models The request's models.
 * @param chapter The chapter being saved.
 * @param markdown The chapter's body in tagged Markdown, without its heading.
 * @returns What changed, or why nothing was saved.
 */
export async function saveChapterText(
	models: BlogModels,
	chapter: Chapter,
	markdown: string,
): Promise<Result<SavedText, Error>> {
	let read = readBlocks(markdown.replace(/\r\n/g, "\n"));
	if (isFailure(read)) return read;
	return saveChapterBlocks(models, chapter, read.data);
}

/**
 * Saves read blocks as a chapter's text and word count, keeping the ids of paragraphs left
 * alone or touched up; a chapter with no blocks yet gets them all as new.
 *
 * @param models The request's models.
 * @param chapter The chapter being saved.
 * @param blocks The chapter's blocks, as `readBlocks` reads them.
 */
export async function saveChapterBlocks(
	models: BlogModels,
	chapter: Chapter,
	blocks: ReadonlyArray<ManuscriptBlock>,
): Promise<Result<SavedText, Error>> {
	let voices = blocks.flatMap((block) =>
		[block.voice, block.together].filter((voice) => voice !== null),
	);
	let { bySlug, created } = await charactersFor(models, chapter.story_id, voices);

	let stored = await models.chapterBlocks.inChapter(chapter.id);
	let next = await Promise.all(
		blocks.map(async (block) => ({ ...block, hash: await textHash(block.markdown) })),
	);
	let aligned = alignBlocks(
		stored.map((block) => ({ hash: block.text_hash, markdown: block.markdown })),
		next,
	);

	let rows = next.map((block, position) => {
		let old = aligned[position];
		return {
			id: old === null || old === undefined ? generateUUID() : stored[old]!.id,
			kept: old !== null && old !== undefined,
			chapter_id: chapter.id,
			position,
			kind: block.kind,
			character_id: block.voice === null ? null : (bySlug.get(block.voice) ?? null),
			together_character_id: block.together === null ? null : (bySlug.get(block.together) ?? null),
			label: block.label,
			markdown: block.markdown,
			text_hash: block.hash,
		};
	});
	let keptIds = new Set(rows.filter((row) => row.kept).map((row) => row.id));
	let removed = stored.filter((block) => !keptIds.has(block.id));
	let words = blocks.reduce((sum, block) => sum + countWords(block.markdown), 0);

	try {
		await writeBlocks(
			models,
			chapter.id,
			rows,
			removed.map((block) => block.id),
		);
	} catch (error) {
		await restoreBlocks(models, chapter.id, stored);
		return failure(error instanceof Error ? error : new Error(String(error)));
	}

	let updated = await models.chapters.update(chapter.id, {
		word_count: words,
		updated_at: new Date().toISOString(),
	});
	if (isFailure(updated)) return failure(updated.error);

	return success({
		kept: keptIds.size,
		added: rows.length - keptIds.size,
		removed: removed.length,
		words,
		newCharacters: created,
	});
}

/** One block row as a save writes it. */
interface BlockRow {
	id: string;
	kept: boolean;
	chapter_id: string;
	position: number;
	kind: string;
	character_id: string | null;
	together_character_id: string | null;
	label: string | null;
	markdown: string;
	text_hash: string;
}

/**
 * Writes a chapter's new blocks in four statements, whatever its length: every row steps aside
 * to a negative position so no two ever share one, kept rows take their new values, new rows
 * go in, and removed rows go last, so a failure part way removes nothing.
 */
async function writeBlocks(
	models: BlogModels,
	chapterId: string,
	rows: ReadonlyArray<BlockRow>,
	removedIds: ReadonlyArray<string>,
): Promise<void> {
	let db = models.chapterBlocks.db;
	let fields = (row: BlockRow) => ({
		id: row.id,
		position: row.position,
		kind: row.kind,
		character_id: row.character_id,
		together_character_id: row.together_character_id,
		label: row.label,
		markdown: row.markdown,
		text_hash: row.text_hash,
	});
	await db.exec(sql`
		update "story_blocks" set "position" = -1 - "position" where "chapter_id" = ${chapterId}
	`);
	let kept = JSON.stringify(rows.filter((row) => row.kept).map(fields));
	await db.exec(sql`
		update "story_blocks" set
			"position" = value ->> '$.position',
			"kind" = value ->> '$.kind',
			"character_id" = value ->> '$.character_id',
			"together_character_id" = value ->> '$.together_character_id',
			"label" = value ->> '$.label',
			"markdown" = value ->> '$.markdown',
			"text_hash" = value ->> '$.text_hash'
		from json_each(${kept})
		where "story_blocks"."id" = value ->> '$.id'
	`);
	let added = JSON.stringify(rows.filter((row) => !row.kept).map(fields));
	await db.exec(sql`
		insert into "story_blocks"
			("id", "chapter_id", "position", "kind", "character_id", "together_character_id",
				"label", "markdown", "text_hash")
		select
			value ->> '$.id', ${chapterId}, value ->> '$.position', value ->> '$.kind',
			value ->> '$.character_id', value ->> '$.together_character_id', value ->> '$.label',
			value ->> '$.markdown', value ->> '$.text_hash'
		from json_each(${added})
	`);
	if (removedIds.length > 0) {
		await db.exec(sql`
			delete from "story_blocks"
			where "id" in (select value from json_each(${JSON.stringify(removedIds)}))
		`);
	}
}

/**
 * Puts a chapter's blocks back as they were before a failed save: rows the save added go and
 * every stored row takes back its values, by id, so comments stay on their paragraphs.
 */
async function restoreBlocks(
	models: BlogModels,
	chapterId: string,
	stored: ReadonlyArray<StoredBlock & { position: number }>,
): Promise<void> {
	let db = models.chapterBlocks.db;
	let ids = JSON.stringify(stored.map((block) => block.id));
	let rows = JSON.stringify(
		stored.map((block) => ({
			id: block.id,
			position: block.position,
			kind: block.kind,
			character_id: block.character_id,
			together_character_id: block.together_character_id,
			label: block.label,
			markdown: block.markdown,
			text_hash: block.text_hash,
		})),
	);
	await db.exec(sql`
		delete from "story_blocks"
		where "chapter_id" = ${chapterId} and "id" not in (select value from json_each(${ids}))
	`);
	await db.exec(sql`
		update "story_blocks" set "position" = -1 - "position" where "chapter_id" = ${chapterId}
	`);
	await db.exec(sql`
		insert into "story_blocks"
			("id", "chapter_id", "position", "kind", "character_id", "together_character_id",
				"label", "markdown", "text_hash")
		select
			value ->> '$.id', ${chapterId}, value ->> '$.position', value ->> '$.kind',
			value ->> '$.character_id', value ->> '$.together_character_id', value ->> '$.label',
			value ->> '$.markdown', value ->> '$.text_hash'
		from json_each(${rows}) where true
		on conflict ("id") do update set
			"position" = excluded."position", "kind" = excluded."kind",
			"character_id" = excluded."character_id",
			"together_character_id" = excluded."together_character_id", "label" = excluded."label",
			"markdown" = excluded."markdown", "text_hash" = excluded."text_hash"
	`);
}
