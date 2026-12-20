/**
 * Tests saving a chapter's text against real D1: kept paragraphs keep their ids through an
 * edit, a new speaker is created awaiting review, and text that does not read as a chapter
 * leaves the chapter as it was.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isFailure, unwrap } from "@sdxc/result";
import { generateUUID } from "@sdxc/uuid/v4";
import { beforeAll, describe, expect, test } from "vitest";

import type { BlogModels } from "~/app/models";
import type { Chapter } from "~/app/models/chapters";

import { chapterMarkdown, saveChapterText } from "~/app/services/stories/chapter-text";
import { importManuscript } from "~/app/services/stories/import";
import { readManuscript } from "~/app/services/stories/manuscript";
import { migratedDatabase } from "~/app/test/d1";
import { bindModels } from "~/app/test/models";

/** A chapter body with narration, a line from Pansy and a scene break. */
const ORIGINAL = [
	"The hall was quiet that morning.",
	'{% .pansy %}\n"Did you hear?" Pansy asked.',
	"---",
	"Nobody answered her.",
].join("\n\n");

let models: BlogModels;
let chapter: Chapter;

beforeAll(async () => {
	models = bindModels(await migratedDatabase());
	let story = unwrap(
		await models.stories.create({ slug: `text-${generateUUID().slice(0, 8)}`, title: "Text" }),
	);
	unwrap(
		await importManuscript(
			models,
			story,
			unwrap(readManuscript(`# Chapter One - Part: Opening\n\n${ORIGINAL}\n`)),
		),
	);
	chapter = (await models.chapters.inStory(story.id))[0]!;
});

describe("saveChapterText", () => {
	test("keeps the ids of unchanged and touched-up paragraphs through an edit", async () => {
		let before = await models.chapterBlocks.inChapter(chapter.id);
		let edited = [
			"The great hall was quiet that morning.",
			"A new paragraph arrives.",
			'{% .pansy %}\n"Did you hear?" Pansy asked.',
			'{% .millicent %}\n"Hear what?"',
			"Nobody answered her.",
		].join("\n\n");

		let saved = unwrap(await saveChapterText(models, chapter, edited));
		let after = await models.chapterBlocks.inChapter(chapter.id);

		expect(after.map((block) => block.markdown)).toEqual([
			"The great hall was quiet that morning.",
			"A new paragraph arrives.",
			'"Did you hear?" Pansy asked.',
			'"Hear what?"',
			"Nobody answered her.",
		]);
		expect(after[0]!.id).toBe(before[0]!.id);
		expect(after[2]!.id).toBe(before[1]!.id);
		expect(after[4]!.id).toBe(before[3]!.id);
		expect(saved).toMatchObject({ kept: 3, added: 2, removed: 1, newCharacters: ["millicent"] });

		let millicent = (await models.storyCharacters.inStory(chapter.story_id)).find(
			(character) => character.slug === "millicent",
		);
		expect(millicent?.reviewed_at).toBeNull();
		expect(after[3]!.character_id).toBe(millicent?.id);
		expect((await models.chapters.find(chapter.id))?.word_count).toBe(saved.words);
	});

	test("writes the saved text back as the Markdown the author edits", async () => {
		let blocks = await models.chapterBlocks.inChapter(chapter.id);
		let cast = await models.storyCharacters.inStory(chapter.story_id);
		expect(chapterMarkdown(blocks, cast)).toContain('{% .millicent %}\n"Hear what?"');
	});

	test("leaves the chapter as it was when the text has an unclosed letter", async () => {
		let before = await models.chapterBlocks.inChapter(chapter.id);
		let saved = await saveChapterText(models, chapter, '<letter from="lucius">\nDear Draco,');
		expect(isFailure(saved)).toBe(true);
		expect(await models.chapterBlocks.inChapter(chapter.id)).toEqual(before);
	});
});
