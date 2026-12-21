/**
 * Tests a story's characters page through the real router and D1: it lists each character with
 * a line out and the chapter they first speak in, leaves a character still to come unlisted,
 * shows a profile picture when one is set, and answers 404 for a story no reader can open.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { unwrap } from "@sdxc/result";
import { generateUUID } from "@sdxc/uuid/v4";
import { env } from "cloudflare:test";
import { beforeAll, describe, expect, test } from "vitest";

import { createWebRouter } from "~/app/initializers/router";
import { importManuscript } from "~/app/services/stories/import";
import { readManuscript } from "~/app/services/stories/manuscript";
import { migratedDatabase } from "~/app/test/d1";
import { bindModels } from "~/app/test/models";
import routes from "~/routes/web";

/** A slug only this file's story uses. */
const SLUG = `cast-${generateUUID().slice(0, 8)}`;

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
function fetchPath(path: string) {
	return createWebRouter(environment()).fetch(new Request(new URL(path, "https://blog.test")));
}

beforeAll(async () => {
	let models = bindModels(await migratedDatabase());
	let story = unwrap(
		await models.stories.create({
			slug: SLUG,
			title: "A Cast Story",
			published_at: "2026-01-01T00:00:00.000Z",
		}),
	);
	let manuscript = unwrap(
		readManuscript(
			[
				"# Chapter One - First Year: The Train",
				"{% .hermione %}\n\u201cHave you seen a toad?\u201d",
				"# Chapter Two - First Year: The Hat",
				"{% .neville %}\n\u201cTrevor!\u201d",
				"{% .hermione %}\n\u201cFound him.\u201d",
				"# Chapter Three - Second Year: The Diary",
				"{% .lockhart %}\n\u201cMy fans!\u201d",
				"",
			].join("\n\n"),
		),
	);
	unwrap(await importManuscript(models, story, manuscript));
	await models.chapters.publishThrough(story.id, 2, "2026-01-02T00:00:00.000Z");
	await models.chapters.publishThrough(story.id, 3, "2999-01-01T00:00:00.000Z");
	let [hermione] = (await models.storyCharacters.inStory(story.id)).filter(
		(character) => character.slug === "hermione",
	);
	let image = unwrap(
		await models.storyImages.create({
			id: generateUUID(),
			story_id: story.id,
			key: "stories/hermione.webp",
			width: 400,
			height: 400,
			alt: "",
			credit: null,
			created_at: "2026-01-01T00:00:00.000Z",
		}),
	);
	unwrap(await models.storyCharacters.update(hermione!.id, { image_id: image.id }));
});

describe("a story's characters page", () => {
	test("list each character with the chapter they first speak in", async () => {
		let response = await fetchPath(routes.storyCast.href({ story: SLUG }));
		expect(response.status).toBe(200);
		let html = await response.text();
		expect(html).toMatch(/Hermione<\/h2>[\s\S]*chapter 1: The Train/);
		expect(html).toMatch(/Neville<\/h2>[\s\S]*chapter 2: The Hat/);
	});

	test("leave a character whose first line is still to come unlisted", async () => {
		let html = await (await fetchPath(routes.storyCast.href({ story: SLUG }))).text();
		expect(html).not.toContain("Lockhart");
	});

	test("show a profile picture when one is set", async () => {
		let html = await (await fetchPath(routes.storyCast.href({ story: SLUG }))).text();
		expect(html).toContain('src="/media/stories/hermione.webp"');
	});

	test("answer 404 for a story that does not exist", async () => {
		let response = await fetchPath(routes.storyCast.href({ story: "no-such-story" }));
		expect(response.status).toBe(404);
	});
});
