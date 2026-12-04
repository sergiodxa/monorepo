/**
 * Drives the AniList title fragment through the real router inside workerd, against a KV
 * snapshot written the way the sync writes it: a title on a shelf renders its details, and
 * any other path answers 404.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { WorkerKVCache } from "@sdxc/cache/worker-kv";
import { unwrap } from "@sdxc/result";
import { env } from "cloudflare:test";
import { beforeAll, describe, expect, test } from "vitest";

import type { AniList } from "~/app/services/integrations";

import { createWebRouter } from "~/app/initializers/router";
import { ANILIST_SNAPSHOTS } from "~/app/services/integrations/anilist";
import { writeSnapshot } from "~/app/services/integrations/snapshot";

const ORIGIN = "https://blog.test";

/** A watched anime on the Screening Room's shelf. */
const WATCHED: AniList.Entry = {
	id: 5114,
	type: "anime",
	title: "Hagane no Renkinjutsushi: FULLMETAL ALCHEMIST",
	cover: null,
	siteUrl: "https://anilist.co/anime/5114",
	format: "TV",
	year: 2009,
	genres: ["Adventure"],
	episodes: 64,
	chapters: null,
	progress: 64,
	score: 10,
	status: "COMPLETED",
	updatedAt: null,
	completedAt: null,
	description: "Two brothers search for the Philosopher's Stone.\n\nTheir journey takes years.",
};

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

/** Requests one URL through the real router. */
function get(path: string): Promise<Response> {
	return createWebRouter(environment()).fetch(new Request(new URL(path, ORIGIN)));
}

beforeAll(async () => {
	let cache = new WorkerKVCache(env.CACHE);
	for (let name of Object.values(ANILIST_SNAPSHOTS)) {
		let data = name === ANILIST_SNAPSHOTS.completed ? [WATCHED] : [];
		unwrap(await writeSnapshot(cache, "anilist", name, data));
	}
});

describe("GET /frames/anilist/:medium/:id", () => {
	test("renders a shelved title's details", async () => {
		let response = await get("/frames/anilist/anime/5114");
		let html = await response.text();

		expect(response.status).toBe(200);
		expect(response.headers.get("X-Robots-Tag")).toBe("noindex");
		expect(html).toContain("Hagane no Renkinjutsushi: FULLMETAL ALCHEMIST");
		expect(html).toContain("Watched · 10/10");
		expect(html).toContain("Their journey takes years.");
		expect(html).toContain('href="https://anilist.co/anime/5114"');
		expect(html).not.toContain("<html");
	});

	test("answers 404 for a title of another medium, one no shelf holds, or a bad id", async () => {
		for (let path of [
			"/frames/anilist/manga/5114",
			"/frames/anilist/anime/1",
			"/frames/anilist/anime/abc",
			"/frames/anilist/film/5114",
		]) {
			expect((await get(path)).status, path).toBe(404);
		}
	});
});
