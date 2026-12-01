/**
 * Drives the CMS integrations screen through the real router inside workerd, signed in as the
 * author: the page renders behind the CMS guards with its popup-friendly opener policy, a
 * granted Music User Token lands in `AUTH` and never in `CACHE`, and the playlist choice saves.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { WorkerKVCache } from "@sdxc/cache/worker-kv";
import { env } from "cloudflare:test";
import { beforeAll, describe, expect, test } from "vitest";

import { createWebRouter } from "~/app/initializers/router";
import {
	readSettings,
	readUserToken,
	SETTINGS_KEY,
	USER_TOKEN_KEY,
} from "~/app/services/integrations/apple-music";
import { migratedDatabase } from "~/app/test/d1";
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

/** Sends one request through a fresh router. */
function fetchPath(path: string, init?: RequestInit) {
	return createWebRouter(environment()).fetch(
		new Request(new URL(path, "https://blog.test"), init),
	);
}

/** Posts a form as the signed-in author's browser would, repeating a field for each value. */
function submit(path: string, fields: Array<[string, string]>) {
	let body = new FormData();
	for (let [name, value] of fields) body.append(name, value);
	return fetchPath(path, {
		method: "POST",
		body,
		headers: { cookie, "sec-fetch-site": "same-origin" },
	});
}

let cookie = "";

beforeAll(async () => {
	let db = await migratedDatabase();
	cookie = await signedInCookie(await seedAdmin(db), environment().COOKIE_SESSION_SECRET);
	await Promise.all([env.AUTH.delete(USER_TOKEN_KEY), env.AUTH.delete(SETTINGS_KEY)]);
});

describe("the integrations CMS", () => {
	test("sends a visitor who is not signed in to log in", async () => {
		let response = await fetchPath(routes.cms.integrations.index.href());
		expect(response.status).toBe(303);
	});

	test("shows both providers, and keeps the opener for Apple's authorization popup", async () => {
		let response = await fetchPath(routes.cms.integrations.index.href(), { headers: { cookie } });

		expect(response.status).toBe(200);
		expect(response.headers.get("cross-origin-opener-policy")).toBe("same-origin-allow-popups");
		let page = await response.text();
		expect(page).toContain("AniList");
		expect(page).toContain("Apple Music");
		expect(page).toContain(routes.cms.integrations.sync.href());
	});

	test("stores a granted token in AUTH, and refuses an empty one", async () => {
		let refused = await submit(routes.cms.integrations.appleMusicToken.href(), [["token", ""]]);
		expect(refused.status).toBe(422);

		let stored = await submit(routes.cms.integrations.appleMusicToken.href(), [
			["token", "music-user-token"],
		]);
		expect(stored.status).toBe(204);

		let auth = new WorkerKVCache(env.AUTH);
		expect(await readUserToken(auth)).toBe("music-user-token");
		expect((await readSettings(auth)).authorizedAt).not.toBeNull();

		let cached = await env.CACHE.list({ prefix: "integrations:apple-music:" });
		for (let key of cached.keys) {
			expect(await env.CACHE.get(key.name)).not.toContain("music-user-token");
		}
	});

	test("saves the playlists checked as public", async () => {
		let saved = await submit(routes.cms.integrations.appleMusicPlaylists.href(), [
			["playlist", "p.one"],
			["playlist", "p.two"],
		]);
		expect(saved.status).toBe(303);
		expect((await readSettings(new WorkerKVCache(env.AUTH))).publicPlaylists).toEqual([
			"p.one",
			"p.two",
		]);

		await submit(routes.cms.integrations.appleMusicPlaylists.href(), []);
		expect((await readSettings(new WorkerKVCache(env.AUTH))).publicPlaylists).toEqual([]);
	});
});
