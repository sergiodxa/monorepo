/**
 * Tests kudos through the real router and D1: given without an account up to a reader's most,
 * taken back on request, kept when the reader signs in, capped per network, refused from
 * another site, and shown on the story's page.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Database } from "remix/data-table";

import { unwrap } from "@sdxc/result";
import { generateUUID } from "@sdxc/uuid/v4";
import { env } from "cloudflare:test";
import { beforeAll, beforeEach, describe, expect, test } from "vitest";

import type { BlogModels } from "~/app/models";

import { createWebRouter } from "~/app/initializers/router";
import { importManuscript } from "~/app/services/stories/import";
import { NETWORK_CHAPTER_CAP } from "~/app/services/stories/kudos";
import { readManuscript } from "~/app/services/stories/manuscript";
import { migratedDatabase } from "~/app/test/d1";
import { bindModels } from "~/app/test/models";
import { seedUser, signedInCookie } from "~/app/test/session";
import routes from "~/routes/web";

/** A slug only this file's story uses. */
const SLUG = `kudos-${generateUUID().slice(0, 8)}`;

/** The session secret the test router signs cookies with. */
const SECRET = "test";

/** A full `App.Env` over the real bindings, with the secrets a local run cannot read. */
function environment(): App.Env {
	return {
		IS_PROD: false,
		CLIENT_ID: "test",
		CLIENT_SECRET: "test",
		COOKIE_SESSION_SECRET: SECRET,
		AUTH: env.AUTH,
		REDIRECTS: env.REDIRECTS,
		CACHE: env.CACHE,
		MCP_RATE_LIMITER: undefined,
		waitUntil: () => {},
	};
}

/** How a test's request differs from a signed-out reader's frame on this site. */
interface Sender {
	cookie?: string;
	ip?: string;
	site?: string;
	frame?: boolean;
}

/** The kudos address of a chapter. */
function kudosPath(chapter: string): string {
	return routes.chapterKudos.index.href({ story: SLUG, chapter });
}

/** Sends one request through the router, the way a reader's browser does. */
function send(path: string, sender: Sender, init: RequestInit = {}) {
	let headers = new Headers({
		"cf-connecting-ip": sender.ip ?? "198.51.100.1",
		"sec-fetch-site": sender.site ?? "same-origin",
	});
	if (sender.frame !== false) headers.set("x-remix-frame", "true");
	if (sender.cookie) headers.set("cookie", sender.cookie);
	if (sender.site) headers.set("origin", "https://elsewhere.com");
	return createWebRouter(environment()).fetch(
		new Request(new URL(path, "https://blog.test"), { ...init, headers }),
	);
}

/** Taps the button of chapter one, or another chapter; a hold also sends its total. */
function tap(kudos: string, sender: Sender = {}, chapter = "1-chapter-one", total?: string) {
	let body = new FormData();
	body.set("kudos", kudos);
	if (total !== undefined) body.set("total", total);
	return send(kudosPath(chapter), sender, { method: "POST", body });
}

/** The reader cookie a response sets, as the browser sends it back. */
function readerCookie(response: Response): string {
	let cookie = response.headers
		.getSetCookie()
		.find((header) => header.startsWith("story-reader="))
		?.split(";")[0];
	expect(cookie).toBeDefined();
	return cookie!;
}

/** Whether the button in a response is pressed. */
async function pressed(response: Response): Promise<boolean> {
	expect(response.status).toBe(200);
	expect(response.headers.get("cache-control")).toBe("no-store");
	return (await response.text()).includes('aria-pressed="true"');
}

let db: Database;
let models: BlogModels;
let chapterId = "";
let storyId = "";

/** Chapter one's kudos. */
function count(): Promise<number> {
	return models.storyKudos.onChapter(chapterId);
}

beforeAll(async () => {
	db = await migratedDatabase();
	models = bindModels(db);
	let story = unwrap(await models.stories.create({ slug: SLUG, title: "A Story Loved" }));
	storyId = story.id;
	let manuscript = unwrap(
		readManuscript(
			"# Chapter One - Part: Opening\n\nFirst.\n\n# Chapter Two - Part: Later\n\nSecond.\n",
		),
	);
	unwrap(await importManuscript(models, story, manuscript));
	let past = new Date(Date.now() - 60_000).toISOString();
	unwrap(await models.stories.update(story.id, { published_at: past }));
	let [first, second] = await models.chapters.inStory(story.id);
	chapterId = first!.id;
	unwrap(
		await models.chapters.update(first!.id, {
			slug: "chapter-one",
			status: "published",
			published_at: past,
		}),
	);
	unwrap(
		await models.chapters.update(second!.id, {
			slug: "chapter-two",
			status: "published",
			published_at: "2999-01-01T09:00:00.000Z",
		}),
	);
});

beforeEach(async () => {
	await models.storyKudos.query().where({ chapter_id: chapterId }).delete();
});

describe("chapter kudos", () => {
	test("count once per signed-out reader and are taken back on request", async () => {
		let first = await tap("give");
		let cookie = readerCookie(first);
		expect(await pressed(first)).toBe(true);
		await tap("give", { cookie });
		expect(await count()).toBe(1);
		expect(await pressed(await send(kudosPath("1-chapter-one"), { cookie }))).toBe(true);
		expect(await pressed(await send(kudosPath("1-chapter-one"), {}))).toBe(false);

		expect(await pressed(await tap("remove", { cookie }))).toBe(false);
		expect(await count()).toBe(0);
	});

	test("add up to the total a held button reached, however often it is sent", async () => {
		let first = await tap("give", {}, undefined, "4");
		let cookie = readerCookie(first);
		expect(await first.text()).toContain('data-given="4"');
		await tap("give", { cookie }, undefined, "4");
		expect(await count()).toBe(4);
		await tap("give", { cookie }, undefined, "2");
		expect(await count()).toBe(4);
		await tap("give", { cookie }, undefined, "10");
		await tap("give");
		expect(await count()).toBe(11);
		expect(await models.storyKudos.inStory(storyId)).toEqual(new Map([[chapterId, 11]]));

		await tap("remove", { cookie });
		expect(await count()).toBe(1);
	});

	test("refuse a total past a reader's most or that is no whole number", async () => {
		for (let total of ["11", "0", "-3", "2.5", "lots"]) {
			expect((await tap("give", {}, undefined, total)).status).toBe(422);
		}
		expect(await count()).toBe(0);
	});

	test("count readers sharing an address apart", async () => {
		await tap("give");
		await tap("give");
		expect(await count()).toBe(2);
	});

	test("stay the reader's own once they sign in", async () => {
		let reader = readerCookie(await tap("give"));
		let session = await signedInCookie(await seedUser(db, "guest"), SECRET, { secondStep: false });
		let cookie = `${reader}; ${session}`;
		expect(await pressed(await send(kudosPath("1-chapter-one"), { cookie }))).toBe(true);
		await tap("give", { cookie }, undefined, "3");
		expect(await count()).toBe(3);
		await tap("remove", { cookie });
		expect(await count()).toBe(0);
	});

	test("read a tampered reader cookie as a new reader", async () => {
		let cookie = readerCookie(await tap("give"));
		let forged = `${cookie.slice(0, -4)}AAAA`;
		expect(await pressed(await send(kudosPath("1-chapter-one"), { cookie: forged }))).toBe(false);
	});

	test("stop counting past a network's cap and say why", async () => {
		let ip = "198.51.100.77";
		for (let index = 0; index < NETWORK_CHAPTER_CAP; index++) await tap("give", { ip });
		let refused = await tap("give", { ip });
		expect(await refused.clone().text()).toContain("Your network has given a lot of kudos");
		expect(await pressed(refused)).toBe(false);
		expect(await count()).toBe(NETWORK_CHAPTER_CAP);
		expect(await pressed(await tap("give", { ip: "198.51.100.78" }))).toBe(true);
	});

	test("return a plain form post to the chapter with the reader remembered", async () => {
		let response = await tap("give", { frame: false });
		expect(response.status).toBe(303);
		expect(response.headers.get("location")).toBe(`/stories/${SLUG}/1-chapter-one#kudos`);
		readerCookie(response);
		expect(await count()).toBe(1);
	});

	test("are refused for a chapter not out yet, an unknown tap and another site", async () => {
		expect((await tap("give", {}, "2-chapter-two")).status).toBe(404);
		expect((await tap("love")).status).toBe(422);
		expect((await tap("give", { site: "cross-site" })).status).toBeGreaterThanOrEqual(400);
		expect(await models.storyKudos.inStory(storyId)).toEqual(new Map());
	});

	test("show on the story's page, which the edge keeps an hour at most", async () => {
		await tap("give");
		await tap("give");
		let response = await send(routes.story.href({ story: SLUG }), { frame: false });
		expect(response.headers.get("cache-control")).toBe(
			"public, max-age=0, s-maxage=3600, must-revalidate",
		);
		expect((await response.text()).match(/aria-label="2 kudos"/g)).toHaveLength(2);
	});

	test("leave the chapter page the same for every reader, its button working without script", async () => {
		let cookie = readerCookie(await tap("give"));
		let path = `/stories/${SLUG}/1-chapter-one`;
		let page = await (await send(path, { cookie, frame: false })).text();
		expect(page).toContain(`action="${path}/kudos"`);
		expect(page).toContain('aria-pressed="false"');
	});
});
