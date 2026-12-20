/**
 * Tests a story's feed and EPUB downloads through the real router and D1: the feed lists only
 * the chapters out, newest first, and the books download as EPUB, while an unknown story or a
 * part the story lacks answers 404.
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
const SLUG = `feeds-${generateUUID().slice(0, 8)}`;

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
			title: "A Feed Story",
			published_at: "2026-01-01T00:00:00.000Z",
		}),
	);
	let manuscript = unwrap(
		readManuscript(
			"# Chapter One - First Year: The Train\n\nThe first morning & more.\n\n# Chapter Two - First Year: The Hat\n\nSecond.\n\n# Chapter Three - Second Year: The Diary\n\nThird.\n",
		),
	);
	unwrap(await importManuscript(models, story, manuscript));
	await models.chapters.publishThrough(story.id, 2, "2026-01-02T00:00:00.000Z");
	await models.chapters.publishThrough(story.id, 3, "2999-01-01T00:00:00.000Z");
});

describe("a story's feed", () => {
	test("lists the chapters out, newest first, and leaves a scheduled one out", async () => {
		let response = await fetchPath(routes.storyFeed.href({ story: SLUG }));
		expect(response.status).toBe(200);
		let xml = await response.text();
		expect(xml).toContain("<title>A Feed Story</title>");
		expect(xml.indexOf("Chapter 2: The Hat")).toBeGreaterThan(-1);
		expect(xml.indexOf("Chapter 2: The Hat")).toBeLessThan(xml.indexOf("Chapter 1: The Train"));
		expect(xml).toContain("The first morning &amp; more.");
		expect(xml).toContain(`https://blog.test/stories/${SLUG}/1-the-train`);
		expect(xml).not.toContain("The Diary");
	});

	test("answers 404 for a story that does not exist", async () => {
		let response = await fetchPath(routes.storyFeed.href({ story: "no-such-story" }));
		expect(response.status).toBe(404);
	});
});

describe("a story's EPUB", () => {
	test("downloads the whole story as an EPUB", async () => {
		let response = await fetchPath(routes.storyEbook.href({ story: SLUG }));
		expect(response.status).toBe(200);
		expect(response.headers.get("content-type")).toBe("application/epub+zip");
		expect(response.headers.get("content-disposition")).toBe(`attachment; filename="${SLUG}.epub"`);
		let bytes = new Uint8Array(await response.arrayBuffer());
		expect(new TextDecoder().decode(bytes.slice(0, 2))).toBe("PK");
	});

	test("downloads one part as an EPUB, and answers 404 for a part the story lacks", async () => {
		let part = await fetchPath(routes.partEbook.href({ story: SLUG, part: "1" }));
		expect(part.status).toBe(200);
		expect(part.headers.get("content-disposition")).toBe(
			`attachment; filename="${SLUG}-first-year.epub"`,
		);
		await part.arrayBuffer();

		let scheduled = await fetchPath(routes.partEbook.href({ story: SLUG, part: "2" }));
		expect(scheduled.status).toBe(404);
		await scheduled.arrayBuffer();
		let missing = await fetchPath(routes.partEbook.href({ story: SLUG, part: "9" }));
		expect(missing.status).toBe(404);
		await missing.arrayBuffer();
	});
});
