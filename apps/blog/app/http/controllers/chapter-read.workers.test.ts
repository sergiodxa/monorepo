/**
 * Tests the anonymous read count through the real router and D1: each read of a published
 * chapter adds one, a chapter readers cannot open counts nothing, and a read sent from another
 * site is refused before it reaches the count.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Database } from "remix/data-table";

import { unwrap } from "@sdxc/result";
import { generateUUID } from "@sdxc/uuid/v4";
import { env } from "cloudflare:test";
import { beforeAll, describe, expect, test } from "vitest";

import type { BlogModels } from "~/app/models";

import { createWebRouter } from "~/app/initializers/router";
import { importManuscript } from "~/app/services/stories/import";
import { readManuscript } from "~/app/services/stories/manuscript";
import { migratedDatabase } from "~/app/test/d1";
import { bindModels } from "~/app/test/models";
import routes from "~/routes/web";

/** A slug only this file's story uses. */
const SLUG = `reads-${generateUUID().slice(0, 8)}`;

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

/** Sends a read the way a reader's browser beacon does, from the given site. */
function sendRead(chapter: string, site = "same-origin") {
	return createWebRouter(environment()).fetch(
		new Request(new URL(routes.chapterRead.href({ story: SLUG, chapter }), "https://blog.test"), {
			method: "POST",
			headers: {
				"sec-fetch-site": site,
				origin: site === "same-origin" ? "https://blog.test" : "https://elsewhere.com",
			},
		}),
	);
}

let db: Database;
let models: BlogModels;
let firstId = "";

beforeAll(async () => {
	db = await migratedDatabase();
	models = bindModels(db);
	let story = unwrap(await models.stories.create({ slug: SLUG, title: "A Story Read" }));
	let manuscript = unwrap(
		readManuscript(
			"# Chapter One - Part: Opening\n\nFirst.\n\n# Chapter Two - Part: Later\n\nSecond.\n",
		),
	);
	unwrap(await importManuscript(models, story, manuscript));
	let past = new Date(Date.now() - 60_000).toISOString();
	unwrap(await models.stories.update(story.id, { published_at: past }));
	let [first, second] = await models.chapters.inStory(story.id);
	firstId = first!.id;
	unwrap(await models.chapters.update(first!.id, { status: "published", published_at: past }));
	unwrap(
		await models.chapters.update(second!.id, {
			status: "published",
			published_at: "2999-01-01T09:00:00.000Z",
		}),
	);
});

describe("the chapter read count", () => {
	test("adds one for each read of a published chapter", async () => {
		expect((await sendRead("1")).status).toBe(204);
		expect((await sendRead("1-chapter-one")).status).toBe(204);
		expect((await models.storyChapterReads.of([firstId])).get(firstId)).toBe(2);
	});

	test("counts nothing for a chapter readers cannot open yet or that does not exist", async () => {
		expect((await sendRead("2")).status).toBe(404);
		expect((await sendRead("9")).status).toBe(404);
	});

	test("reads the counts of a story past a hundred chapters", async () => {
		let ids = [firstId, ...Array.from({ length: 120 }, () => generateUUID())];
		expect((await models.storyChapterReads.of(ids)).get(firstId)).toBe(2);
	});

	test("refuses a read sent from another site", async () => {
		let before = (await models.storyChapterReads.of([firstId])).get(firstId);
		let refused = await sendRead("1", "cross-site");
		expect(refused.status).toBeGreaterThanOrEqual(400);
		expect((await models.storyChapterReads.of([firstId])).get(firstId)).toBe(before);
	});
});
