/**
 * Importing a manuscript into a story and reading it back: every chapter lands as a draft
 * with its blocks and cast, a second import is refused, and readers find only the published
 * chapters of a published story.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isFailure, unwrap } from "@sdxc/result";
import { describe, expect, test } from "vitest";

import { PUBLIC_PAGE } from "~/app/initializers/cache";
import { castOf } from "~/app/services/stories/cast";
import { importManuscript, importRows } from "~/app/services/stories/import";
import { readManuscript } from "~/app/services/stories/manuscript";
import { chapterPage, storyCacheControl, storyPage } from "~/app/services/stories/reading";
import { testDatabase } from "~/app/test/database";
import { bindModels } from "~/app/test/models";

/** A two-chapter manuscript with speech, a letter and a scene break. */
const MANUSCRIPT = [
	"# Chapter One - First Year: The Shop",
	"",
	"{% .pansy %}",
	"“Hello.”",
	"",
	"---",
	"",
	'<letter from="narcissa">',
	"*My darling,*",
	"</letter>",
	"",
	"# Chapter Two - First Year: The Train",
	"",
	"{% .dracaena %}",
	"“Goodbye.”",
	"",
].join("\n");

/** A database with an empty story and the manuscript read. */
async function setup() {
	let models = bindModels(await testDatabase());
	let story = unwrap(await models.stories.create({ slug: "test", title: "Test" }));
	return { models, story, manuscript: unwrap(readManuscript(MANUSCRIPT)) };
}

describe("importManuscript", () => {
	test("writes every chapter as a draft with its blocks, parts and cast", async () => {
		let { models, story, manuscript } = await setup();
		let summary = unwrap(await importManuscript(models, story, manuscript));

		expect(summary).toMatchObject({ chapters: 2, blocks: 4, parts: ["First Year"] });
		let chapters = await models.chapters
			.query()
			.where({ story_id: story.id })
			.orderBy("number", "asc")
			.all();
		expect(chapters.map((chapter) => [chapter.number, chapter.slug, chapter.status])).toEqual([
			[1, "the-shop", "draft"],
			[2, "the-train", "draft"],
		]);
		let blocks = await models.chapterBlocks.inChapter(chapters[0]!.id);
		expect(blocks.map((block) => block.kind)).toEqual(["paragraph", "break", "letter"]);
		let voices = await models.storyCharacters.inStory(story.id);
		expect(voices.map((voice) => voice.slug).sort()).toEqual(["dracaena", "narcissa", "pansy"]);
		expect(voices.find((voice) => voice.slug === "narcissa")?.hand).toBe("dancing-script");
	});

	test("refuses a story that already has chapters", async () => {
		let { models, story, manuscript } = await setup();
		unwrap(await importManuscript(models, story, manuscript));

		let again = await importManuscript(models, story, manuscript);
		expect(isFailure(again) && again.error.message).toMatch(/already has chapters/);
	});
});

describe("importRows", () => {
	test("builds the same rows the import writes, without a database", async () => {
		let manuscript = unwrap(readManuscript(MANUSCRIPT));
		let rows = await importRows("story", manuscript, "2026-12-17T00:00:00.000Z");

		expect(rows.summary).toMatchObject({ chapters: 2, blocks: 4, parts: ["First Year"] });
		expect(rows.parts).toEqual([
			{ id: expect.any(String), story_id: "story", position: 0, title: "First Year" },
		]);
		expect(rows.voices.map((voice) => voice.slug).sort()).toEqual([
			"dracaena",
			"narcissa",
			"pansy",
		]);
		expect(rows.chapters.map((chapter) => [chapter.number, chapter.slug, chapter.status])).toEqual([
			[1, "the-shop", "draft"],
			[2, "the-train", "draft"],
		]);
		expect(rows.chapters.every((chapter) => chapter.part_id === rows.parts[0]!.id)).toBe(true);
		expect(rows.blocks).toHaveLength(4);
		expect(rows.blocks.filter((block) => block.chapter_id === rows.chapters[1]!.id)).toHaveLength(
			1,
		);
		let pansy = rows.voices.find((voice) => voice.slug === "pansy");
		expect(rows.blocks[0]).toMatchObject({
			kind: "paragraph",
			character_id: pansy?.id,
			position: 0,
		});
		expect(rows.blocks[0]?.text_hash).toMatch(/^[0-9a-f]{64}$/);
	});
});

describe("castOf", () => {
	test("gives every character a color pair of their own", () => {
		let chapters = [
			{
				number: 1,
				part: null,
				title: "A",
				wordCount: 0,
				blocks: Array.from({ length: 80 }, (_, index) => ({
					kind: "paragraph" as const,
					voice: `character-${index}`,
					together: null,
					label: null,
					markdown: "“Hi.”",
				})),
			},
		];
		let cast = castOf(chapters);
		expect(new Set(cast.map((member) => member.colorLight)).size).toBe(80);
		expect(new Set(cast.map((member) => member.colorDark)).size).toBe(80);
	});
});

describe("reading", () => {
	test("shows only published chapters of a published story", async () => {
		let { models, story, manuscript } = await setup();
		unwrap(await importManuscript(models, story, manuscript));
		let now = new Date().toISOString();

		expect(await storyPage(models, "test", now)).toBeNull();

		unwrap(await models.stories.update(story.id, { published_at: now }));
		await models.chapters.publishThrough(story.id, 1, now);

		let page = await storyPage(models, "test", now);
		expect(page?.chapters).toBe(1);
		expect(await chapterPage(models, "test", 2, now)).toBeNull();
		let chapter = await chapterPage(models, "test", 1, now);
		expect(chapter?.next).toBeNull();
		expect(chapter?.blocks).toHaveLength(3);
	});

	test("caches the story's pages only until its next scheduled chapter", async () => {
		let { models, story, manuscript } = await setup();
		unwrap(await importManuscript(models, story, manuscript));
		let now = new Date("2026-12-17T12:00:00.000Z");

		expect(await storyCacheControl(models, [story.id], now)).toBe(PUBLIC_PAGE);
		await models.chapters.publishThrough(story.id, 1, "2026-12-17T13:00:00.000Z");
		expect(await storyCacheControl(models, [story.id], now)).toBe(
			"public, max-age=0, s-maxage=3600, must-revalidate",
		);
	});
});
