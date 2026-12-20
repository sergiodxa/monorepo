/**
 * Tests writing chapters in the CMS through the real router and D1: a pasted heading fills a
 * new chapter, a number already taken is refused, saving text keeps the ids of kept paragraphs,
 * and a draft previews.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Database } from "remix/data-table";

import { unwrap } from "@sdxc/result";
import { generateUUID } from "@sdxc/uuid/v4";
import { env } from "cloudflare:test";
import { beforeAll, describe, expect, test } from "vitest";

import { createWebRouter } from "~/app/initializers/router";
import { importManuscript } from "~/app/services/stories/import";
import { readManuscript } from "~/app/services/stories/manuscript";
import { migratedDatabase } from "~/app/test/d1";
import { bindModels } from "~/app/test/models";
import { seedAdmin, signedInCookie } from "~/app/test/session";
import routes from "~/routes/web";

/** A full `App.Env` over the real bindings, with the secrets a local run cannot read. */
function environment(): App.Env {
	return {
		IS_PROD: false,
		CLIENT_ID: "test",
		CLIENT_SECRET: "test",
		COOKIE_SESSION_SECRET: "test",
		AUTH: env.AUTH,
		REDIRECTS: env.REDIRECTS,
		CACHE: env.CACHE,
		MCP_RATE_LIMITER: undefined,
		waitUntil: () => {},
	};
}

/** Sends one request through the router, the way the Worker entrypoint does. */
function fetchPath(path: string, init?: RequestInit) {
	return createWebRouter(environment()).fetch(
		new Request(new URL(path, "https://blog.test"), init),
	);
}

/** Submits a CMS form as the signed-in author's browser would. */
function submit(path: string, fields: Record<string, string | File>) {
	let body = new FormData();
	for (let [name, value] of Object.entries(fields)) body.set(name, value);
	return fetchPath(path, {
		method: "POST",
		body,
		headers: { cookie, "sec-fetch-site": "same-origin" },
	});
}

let db: Database;
let cookie = "";
let storyId = "";

beforeAll(async () => {
	db = await migratedDatabase();
	cookie = await signedInCookie(await seedAdmin(db), environment().COOKIE_SESSION_SECRET);
	let models = bindModels(db);
	let story = unwrap(
		await models.stories.create({
			slug: `chapters-${generateUUID().slice(0, 8)}`,
			title: "Chapters",
		}),
	);
	storyId = story.id;
	unwrap(
		await importManuscript(
			models,
			story,
			unwrap(readManuscript("# Chapter One - First Year: Start\n\nFirst paragraph here.\n")),
		),
	);
});

describe("writing chapters in the CMS", () => {
	test("places a new chapter last, in the last chapter's part", async () => {
		let page = await fetchPath(routes.cms.chapters.new.href({ storyId }), { headers: { cookie } });
		let html = await page.text();
		expect(page.status).toBe(200);
		expect(html).not.toContain('name="number"');
		expect(html).toMatch(/Goes in as chapter (<!-- -->)?2,/);
		expect(html).toContain('value="First Year"');
	});

	test("adds a pasted chapter as a draft, its heading filling the blank fields", async () => {
		let created = await submit(routes.cms.chapters.create.href({ storyId }), {
			part: "",
			title: "",
			note_before: "Thanks for reading.",
			text: '# Chapter Two - Second Year: Onward\n\nOpening line.\n\n{% .pansy %}\n"Hi," said Pansy.',
		});
		expect(created.status).toBe(303);
		let models = bindModels(db);
		let chapter = (await models.chapters.inStory(storyId)).find((it) => it.number === 2)!;
		expect(chapter).toMatchObject({
			title: "Onward",
			status: "draft",
			note_before: "Thanks for reading.",
		});
		let part = (await models.storyParts.inStory(storyId)).find((it) => it.id === chapter.part_id);
		expect(part?.title).toBe("Second Year");
		expect((await models.chapterBlocks.inChapter(chapter.id)).length).toBe(2);
	});

	test("refuses a chapter without a title, keeping what was sent", async () => {
		let refused = await submit(routes.cms.chapters.create.href({ storyId }), {
			title: "",
			text: "Kept text.",
		});
		expect(refused.status).toBe(422);
		let html = await refused.text();
		expect(html).toContain("Give the chapter a title.");
		expect(html).toContain("Kept text.");
	});

	test("saves text keeping a touched-up paragraph's id, and previews the draft", async () => {
		let models = bindModels(db);
		let chapter = (await models.chapters.inStory(storyId)).find((it) => it.number === 2)!;
		let [first] = await models.chapterBlocks.inChapter(chapter.id);
		let ids = { storyId, id: chapter.id };

		let saved = await submit(routes.cms.chapters.update.href(ids), {
			_method: "PUT",
			title: "Onward Again",
			note_before: "Where it goes.",
			status: "draft",
			text: 'The opening line.\n\n{% .pansy %}\n"Hi," said Pansy.\n\nA new ending.',
		});
		expect(saved.status).toBe(303);
		let blocks = await models.chapterBlocks.inChapter(chapter.id);
		expect(blocks[0]!.id).toBe(first!.id);
		expect(blocks.map((block) => block.markdown)).toContain("A new ending.");

		expect(await models.chapters.find(chapter.id)).toMatchObject({
			title: "Onward Again",
			note_before: "Where it goes.",
		});

		let edit = await (
			await fetchPath(routes.cms.chapters.edit.href(ids), { headers: { cookie } })
		).text();
		expect(edit).toContain("{% .pansy %}");

		let preview = await fetchPath(routes.cms.chapterPreview.href(ids), { headers: { cookie } });
		expect(preview.status).toBe(200);
		expect(await preview.text()).toContain("A new ending.");
	});

	test("refuses text with an unclosed letter, keeping what was sent and saving nothing", async () => {
		let models = bindModels(db);
		let chapter = (await models.chapters.inStory(storyId)).find((it) => it.number === 2)!;
		let before = await models.chapterBlocks.inChapter(chapter.id);
		let refused = await submit(routes.cms.chapters.update.href({ storyId, id: chapter.id }), {
			_method: "PUT",
			title: "Renamed while broken",
			status: "draft",
			text: '<letter from="lucius">\nDear Draco,',
		});
		expect(refused.status).toBe(422);
		let html = await refused.text();
		expect(html).toContain("Renamed while broken");
		expect(html).toContain("Dear Draco,");
		expect(await models.chapterBlocks.inChapter(chapter.id)).toEqual(before);
		expect((await models.chapters.find(chapter.id))?.title).toBe("Onward Again");
	});

	test("saves an edit to a published chapter of a story without a cover", async () => {
		let models = bindModels(db);
		let chapter = (await models.chapters.inStory(storyId)).find((it) => it.number === 1)!;
		let past = new Date(Date.now() - 60_000).toISOString();
		unwrap(await models.chapters.update(chapter.id, { status: "published", published_at: past }));
		let saved = await submit(routes.cms.chapters.update.href({ storyId, id: chapter.id }), {
			_method: "PUT",
			title: "Start",
			status: "published",
			text: "First paragraph here, fixed.",
		});
		expect(saved.status).toBe(303);
		expect((await models.chapters.find(chapter.id))?.published_at).toBe(past);

		let draft = (await models.chapters.inStory(storyId)).find((it) => it.number === 2)!;
		let refused = await submit(routes.cms.chapters.update.href({ storyId, id: draft.id }), {
			_method: "PUT",
			title: draft.title,
			status: "published",
			text: "Opening line.",
		});
		expect(refused.status).toBe(422);
		expect(await refused.text()).toContain("Upload a cover before publishing.");
	});

	test("keeps the chapter pages from a signed-out visitor", async () => {
		let page = await fetchPath(routes.cms.chapters.new.href({ storyId }));
		expect(page.status).not.toBe(200);
	});
});
