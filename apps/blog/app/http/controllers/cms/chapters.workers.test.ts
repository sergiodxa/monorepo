/**
 * Tests chapter management through the real router and D1, signed in as the author: creating a
 * chapter in a story with its slug suggested from the story and number, and refusing a number
 * another live chapter of the same story already holds.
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
import { collectionValues } from "~/app/models/topics";
import { migratedDatabase } from "~/app/test/d1";
import { bindModels } from "~/app/test/models";
import { seedAdmin, signedInCookie } from "~/app/test/session";
import routes from "~/routes/web";

/** A marker only this file's rows carry, keeping them apart from other files' rows. */
const MARK = generateUUID().slice(0, 8);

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

/** Builds the router and sends one request through it, the way the Worker entrypoint does. */
function fetchPath(path: string, init?: RequestInit) {
	return createWebRouter(environment()).fetch(
		new Request(new URL(path, "https://blog.test"), init),
	);
}

/** Submits a CMS form as the signed-in author's browser would; a list sends one entry per value. */
function submit(path: string, fields: Record<string, string | Array<string>>) {
	let body = new FormData();
	for (let [name, value] of Object.entries(fields)) {
		for (let entry of typeof value === "string" ? [value] : value) body.append(name, entry);
	}
	return fetchPath(path, {
		method: "POST",
		body,
		headers: { cookie, "sec-fetch-site": "same-origin" },
	});
}

let db: Database;
let cookie = "";

beforeAll(async () => {
	db = await migratedDatabase();
	cookie = await signedInCookie(await seedAdmin(db), environment().COOKIE_SESSION_SECRET);
});

describe("the chapters CMS", () => {
	test("creates a chapter in its story, suggesting its slug, and refuses a taken number", async () => {
		let models = bindModels(db);
		let story = unwrap(
			await models.stories.create(
				collectionValues("story", { slug: `tale-${MARK}`, title: `Tale ${MARK}` }),
			),
		);

		let form = await (
			await fetchPath(routes.cms.chapters.new.href(), { headers: { cookie } })
		).text();
		expect(form).toContain(`value="${story.id}"`);

		let created = await submit(routes.cms.chapters.create.href(), {
			title: "The Beginning",
			slug: "",
			story_id: story.id,
			chapter_number: "1",
			author_note: "",
			content: "It began.",
			published_at: "",
		});
		expect(created.status).toBe(303);

		let chapter = await models.chapters.findBySlug(`tale-${MARK}-1`);
		if (chapter === null) throw new Error("the chapter was created");
		expect(chapter.meta).toMatchObject({
			title: "The Beginning",
			story_id: story.id,
			chapter_number: "1",
			content: "It began.",
		});
		expect(chapter.meta.author_note ?? null).toBeNull();
		expect(created.headers.get("location")).toBe(routes.cms.chapters.edit.href({ id: chapter.id }));

		let again = await submit(routes.cms.chapters.create.href(), {
			title: "Another Beginning",
			slug: `another-${MARK}`,
			story_id: story.id,
			chapter_number: "1.0",
			author_note: "",
			content: "It began again.",
			published_at: "",
		});
		expect(again.status).toBe(422);
		expect(await again.text()).toContain("The Beginning");
		expect(await models.chapters.findBySlug(`another-${MARK}`)).toBeNull();

		let edited = await submit(routes.cms.chapters.update.href({ id: chapter.id }), {
			_method: "PUT",
			title: "The Beginning",
			slug: chapter.meta.slug,
			story_id: story.id,
			chapter_number: "1",
			author_note: "Mild peril.",
			content: "It began.",
			published_at: "",
		});
		expect(edited.status).toBe(303);
		expect((await models.chapters.find(chapter.id))?.meta.author_note).toBe("Mild peril.");
	});

	test("refuses a chapter without a story", async () => {
		let refused = await submit(routes.cms.chapters.create.href(), {
			title: "Adrift",
			slug: `adrift-${MARK}`,
			story_id: "",
			chapter_number: "1",
			author_note: "",
			content: "No story.",
			published_at: "",
		});
		expect(refused.status).toBe(422);
		expect(await bindModels(db).chapters.findBySlug(`adrift-${MARK}`)).toBeNull();
	});
});
