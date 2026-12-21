/**
 * Tests syncing a manuscript into a story with chapters against real D1: an edited chapter
 * keeps its status and paragraph ids, a new chapter comes in as a draft in a new part, and a
 * chapter the manuscript leaves out is untouched, and a change to who speaks a line, with its
 * words the same, still reaches the stored chapter.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { unwrap } from "@sdxc/result";
import { generateUUID } from "@sdxc/uuid/v4";
import { expect, test } from "vitest";

import { importManuscript } from "~/app/services/stories/import";
import { readManuscript } from "~/app/services/stories/manuscript";
import { syncManuscript } from "~/app/services/stories/sync";
import { migratedDatabase } from "~/app/test/d1";
import { bindModels } from "~/app/test/models";

test("syncs edits in place, adds new chapters as drafts and leaves the rest alone", async () => {
	let models = bindModels(await migratedDatabase());
	let story = unwrap(
		await models.stories.create({ slug: `sync-${generateUUID().slice(0, 8)}`, title: "Sync" }),
	);
	unwrap(
		await importManuscript(
			models,
			story,
			unwrap(
				readManuscript(
					"# Chapter One - First Year: Start\n\nAlpha beta gamma.\n\nDelta epsilon.\n\n" +
						"# Chapter Two - First Year: Middle\n\nUnchanged text.\n\n" +
						"# Chapter Three - First Year: Late\n\nLeft out of the next manuscript.\n",
				),
			),
		),
	);
	let [one, two, three] = await models.chapters.inStory(story.id);
	let past = new Date(Date.now() - 60_000).toISOString();
	unwrap(await models.chapters.update(one!.id, { status: "published", published_at: past }));
	let before = await models.chapterBlocks.inChapter(one!.id);

	let summary = unwrap(
		await syncManuscript(
			models,
			story,
			unwrap(
				readManuscript(
					"# Chapter One - First Year: Start Again\n\nAlpha beta gamma.\n\nDelta epsilon zeta.\n\n" +
						"# Chapter Two - First Year: Middle\n\nUnchanged text.\n\n" +
						"# Chapter Four - Second Year: Next\n\nBrand new.\n",
				),
			),
		),
	);

	expect(summary).toMatchObject({ created: [4], updated: [1], unchanged: [2], untouched: [3] });
	let after = await models.chapters.inStory(story.id);
	let updated = after.find((chapter) => chapter.id === one!.id)!;
	expect(updated).toMatchObject({ title: "Start Again", status: "published", published_at: past });
	let blocks = await models.chapterBlocks.inChapter(one!.id);
	expect(blocks.map((block) => block.id)).toEqual(before.map((block) => block.id));
	expect(blocks[1]!.markdown).toBe("Delta epsilon zeta.");
	expect(after.find((chapter) => chapter.id === two!.id)?.updated_at).toBe(two!.updated_at);
	expect(after.find((chapter) => chapter.id === three!.id)?.title).toBe("Late");

	let added = after.find((chapter) => chapter.number === 4)!;
	expect(added.status).toBe("draft");
	let parts = await models.storyParts.inStory(story.id);
	expect(parts.find((part) => part.id === added.part_id)?.title).toBe("Second Year");
	expect((await models.chapterBlocks.inChapter(added.id)).map((block) => block.markdown)).toEqual([
		"Brand new.",
	]);
});

test("syncs a chapter whose only change is who speaks a line", async () => {
	let models = bindModels(await migratedDatabase());
	let story = unwrap(
		await models.stories.create({
			slug: `speakers-${generateUUID().slice(0, 8)}`,
			title: "Voices",
		}),
	);
	let chapter = (speakers: string) =>
		unwrap(
			readManuscript(`# Chapter One - Start\n\n{% ${speakers} %}\n“Yes,” they said together.\n`),
		);
	unwrap(await importManuscript(models, story, chapter(".dracaena")));

	let summary = unwrap(await syncManuscript(models, story, chapter(".dracaena .theo")));

	expect(summary).toMatchObject({ updated: [1], unchanged: [] });
	let [stored] = await models.chapters.inStory(story.id);
	let [block] = await models.chapterBlocks.inChapter(stored!.id);
	let characters = await models.storyCharacters.inStory(story.id);
	let slugOf = (id: string | null) => characters.find((character) => character.id === id)?.slug;
	expect([slugOf(block!.character_id), slugOf(block!.together_character_id)]).toEqual([
		"dracaena",
		"theo",
	]);
});
