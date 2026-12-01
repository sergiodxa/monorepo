/**
 * Tests collection topics against a migrated in-memory D1: every topic saved before topic
 * types existed reads as a plain topic, a specialized topic keeps its metadata in
 * `topic_meta`, a post filed in a topic is found by `topic:`, and a story's chapters read in
 * narrative order whatever their publish dates.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Database } from "remix/data-table";

import { isFailure, unwrap } from "@sdxc/result";
import { sql } from "remix/data-table";
import { beforeEach, describe, expect, test } from "vitest";

import { byChapterNumber, chapterNumberOf } from "~/app/models/chapters";
import { serializeTopicIds, topicIdsOf } from "~/app/models/placement";
import { PostSearch } from "~/app/models/search";
import { collectionValues } from "~/app/models/topics";
import { testDatabase } from "~/app/test/database";
import { seedAuthor } from "~/app/test/fixtures";
import { bindModels } from "~/app/test/models";

/** A publish date safely in the past. */
const PAST = "2026-01-15T10:00:00.000Z";

let db: Database;
let author: string;

beforeEach(async () => {
	db = await testDatabase();
	author = await seedAuthor(db);
});

/** The canonical query of a topic listing what is filed in `id`, narrowed by `extra`. */
function filedIn(id: string, extra = ""): string {
	return unwrap(PostSearch.canonical(`topic:${id} ${extra}`.trim()));
}

describe("topic types", () => {
	test("every existing topic reads as a plain topic", async () => {
		let topics = await bindModels(db).topics.findAll();
		expect(topics.length).toBeGreaterThan(0);
		expect(new Set(topics.map((topic) => topic.type))).toEqual(new Set(["topic"]));
	});

	test("a notebook keeps its folder color and sections in topic_meta", async () => {
		let models = bindModels(db);
		let notebook = unwrap(
			await models.notebooks.create({
				slug: "japanese",
				title: "Japanese",
				query: "kind:til tag:japanese",
				meta: { color: "red", sections: "Hiragana\nKanji\n\nKanji" },
			}),
		);
		expect(notebook.type).toBe("notebook");

		let read = await models.notebooks.find(notebook.id);
		expect(read?.meta.color).toBe("red");

		let rows = await db.exec(
			sql`select "key", "value" from "topic_meta" where "topic_id" = ${notebook.id} order by "key"`,
		);
		expect(rows.rows).toEqual([
			{ key: "color", value: "red" },
			{ key: "sections", value: "Hiragana\nKanji\n\nKanji" },
		]);
	});

	test("deleting a topic removes its metadata", async () => {
		let models = bindModels(db);
		let story = unwrap(
			await models.stories.create(
				collectionValues("story", {
					slug: "a-story",
					title: "A Story",
					meta: { synopsis: "Once." },
				}),
			),
		);
		unwrap(await models.topics.delete(story.id));
		let rows = await db.exec(sql`select count(*) as "n" from "topic_meta"`);
		expect(rows.rows).toEqual([{ n: 0 }]);
	});
});

describe("membership", () => {
	test("topic: finds the posts filed in a topic and nothing else", async () => {
		let models = bindModels(db);
		let project = unwrap(
			await models.projects.create(collectionValues("project", { slug: "sdxc", title: "sdxc" })),
		);
		expect(project.query).toBe(filedIn(project.id));

		unwrap(
			await models.articles.create({
				author_id: author,
				published_at: PAST,
				meta: {
					slug: "filed",
					title: "Filed",
					content: "In the project.",
					topics: serializeTopicIds([project.id]),
				},
			}),
		);
		unwrap(
			await models.articles.create({
				author_id: author,
				published_at: PAST,
				meta: { slug: "loose", title: "Loose", content: "Nowhere." },
			}),
		);

		let query = unwrap(PostSearch.parse(filedIn(project.id)));
		if (query === null) throw new Error("The membership query parses.");
		let hits = await PostSearch.all(db, query);
		expect(hits.map((hit) => hit.slug)).toEqual(["filed"]);
		expect(hits[0]?.tags).toEqual([]);
	});

	test("reads the topic ids a post is filed in, ignoring what is not a list", () => {
		expect(topicIdsOf('["a", "b", "a", " "]')).toEqual(["a", "b"]);
		expect(topicIdsOf("not json")).toEqual([]);
		expect(topicIdsOf(undefined)).toEqual([]);
		expect(serializeTopicIds([])).toBeNull();
	});
});

describe("chapters", () => {
	test("a story lists its chapters by number, never by publish date", async () => {
		let models = bindModels(db);
		let story = unwrap(
			await models.stories.create(collectionValues("story", { slug: "tale", title: "Tale" })),
		);
		let write = (number: string, published: string, slug: string) =>
			models.chapters.create({
				author_id: author,
				published_at: published,
				meta: { slug, title: slug, content: "…", story_id: story.id, chapter_number: number },
			});
		unwrap(await write("2", "2026-01-01T00:00:00.000Z", "second"));
		unwrap(await write("1", "2026-03-01T00:00:00.000Z", "first"));
		unwrap(await write("1.5", "2026-02-01T00:00:00.000Z", "interlude"));
		unwrap(await write("10", "2025-01-01T00:00:00.000Z", "tenth"));

		let chapters = await models.chapters.findForStory(story.id);
		expect(chapters.map((chapter) => chapter.meta.slug)).toEqual([
			"first",
			"interlude",
			"second",
			"tenth",
		]);

		expect(story.query).toBe(filedIn(story.id, "kind:chapter"));
		let query = unwrap(PostSearch.parse(story.query));
		if (query === null) throw new Error("The story query parses.");
		let hits = await PostSearch.all(db, query);
		expect(hits).toHaveLength(4);
	});

	test("a chapter needs an existing story and a positive number", async () => {
		let models = bindModels(db);
		let refused = await models.chapters.create({
			author_id: author,
			meta: { slug: "x", title: "X", content: "…", story_id: "missing", chapter_number: "1" },
		});
		expect(isFailure(refused)).toBe(true);

		let story = unwrap(
			await models.stories.create(collectionValues("story", { slug: "tale", title: "Tale" })),
		);
		let unnumbered = await models.chapters.create({
			author_id: author,
			meta: { slug: "y", title: "Y", content: "…", story_id: story.id, chapter_number: "one" },
		});
		expect(isFailure(unnumbered)).toBe(true);
	});

	test("orders an unnumbered chapter last", () => {
		let row = (chapter_number: string) => ({
			created_at: PAST,
			published_at: PAST,
			meta: { chapter_number },
		});
		expect(chapterNumberOf("3")).toBe(3);
		expect(Number.isNaN(chapterNumberOf("0"))).toBe(true);
		expect(
			[row(""), row("2"), row("1")].sort(byChapterNumber).map((r) => r.meta.chapter_number),
		).toEqual(["1", "2", ""]);
	});
});
