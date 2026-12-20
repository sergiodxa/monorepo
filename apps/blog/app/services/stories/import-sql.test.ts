/**
 * Rendering an import's rows as SQL: literals survive quotes and newlines, nulls stay `NULL`,
 * and the statements run in an order whose references always resolve.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { createD1Database } from "@sdxc/cloudflare-mocks";
import { unwrap } from "@sdxc/result";
import { describe, expect, test } from "vitest";

import { openDatabase } from "~/app/initializers/database";
import { importRows } from "~/app/services/stories/import";
import { importSql, insertStatement, sqlLiteral } from "~/app/services/stories/import-sql";
import { readManuscript } from "~/app/services/stories/manuscript";
import { applyMigrations } from "~/app/test/fixtures";
import { bindModels } from "~/app/test/models";

describe("sqlLiteral", () => {
	test("doubles a quote and keeps a newline inside the string", () => {
		expect(sqlLiteral("Pansy's\nletter")).toBe("'Pansy''s\nletter'");
	});

	test("writes null as NULL and numbers bare", () => {
		expect(sqlLiteral(null)).toBe("NULL");
		expect(sqlLiteral(42)).toBe("42");
	});
});

describe("insertStatement", () => {
	test("quotes every column and renders each value", () => {
		expect(
			insertStatement("story_parts", { id: "p", position: 0, title: "It's", hand: null }),
		).toBe(
			`INSERT INTO "story_parts" ("id", "position", "title", "hand") VALUES ('p', 0, 'It''s', NULL);`,
		);
	});
});

describe("importSql", () => {
	test("loads into a database with the story migration and reads back intact", async () => {
		let manuscript = unwrap(
			readManuscript(
				"# Chapter One - First Year: The Shop\n\n{% .pansy %}\n“Pansy's here.”\n\nNarration.\n",
			),
		);
		let now = "2026-12-17T00:00:00.000Z";
		let rows = await importRows("s1", manuscript, now);
		let sql = importSql(rows, {
			id: "s1",
			slug: "test",
			title: "Test's",
			created_at: now,
			updated_at: now,
		});

		let binding = createD1Database();
		await applyMigrations(binding);
		await binding.exec(sql);
		let models = bindModels(openDatabase(binding));

		expect((await models.stories.findBySlug("test"))?.title).toBe("Test's");
		let blocks = await models.chapterBlocks.inChapter(rows.chapters[0]!.id);
		expect(blocks.map((block) => [block.markdown, block.character_id === null])).toEqual([
			["“Pansy's here.”", false],
			["Narration.", true],
		]);
	});
});
