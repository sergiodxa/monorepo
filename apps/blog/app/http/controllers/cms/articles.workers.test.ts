/**
 * Tests filing an article from the CMS through the real router and D1, signed in as the author:
 * the collections it is checked into, its room and section and the outside work it is about are
 * stored as its meta, and fields left blank on a later save clear what was stored.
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
import { topicIdsOf } from "~/app/models/placement";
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

describe("filing an article from the CMS", () => {
	test("stores its collections, room, section and reference, and a blank save clears them", async () => {
		let models = bindModels(db);
		let project = unwrap(
			await models.projects.create(
				collectionValues("project", { slug: `sdxc-${MARK}`, title: `sdxc ${MARK}` }),
			),
		);
		let series = unwrap(
			await models.series.create(
				collectionValues("series", { slug: `intro-${MARK}`, title: `Intro ${MARK}` }),
			),
		);

		let form = await (
			await fetchPath(routes.cms.articles.new.href(), { headers: { cookie } })
		).text();
		expect(form).toContain(`value="${project.id}"`);
		expect(form).toContain(`value="${series.id}"`);

		let slug = `filed-${MARK}`;
		let created = await submit(routes.cms.articles.create.href(), {
			title: "Filed",
			slug,
			locale: "en",
			content: "In a project and a series.",
			topics: [project.id, series.id],
			room: "workshop",
			section: "",
			external_provider: "anilist",
			external_type: "anime",
			external_id: "21",
			external_episode: "3",
			external_title: "One Piece",
			external_url: "https://anilist.co/anime/21",
			spoilers: "on",
		});
		expect(created.status).toBe(303);

		let article = await models.articles.findBySlug(slug);
		if (article === null) throw new Error("the article was created");
		expect(topicIdsOf(article.meta.topics ?? undefined)).toEqual([project.id, series.id]);
		expect(article.meta).toMatchObject({
			room: "workshop",
			external_provider: "anilist",
			external_type: "anime",
			external_id: "21",
			external_episode: 3,
			external_title: "One Piece",
			external_url: "https://anilist.co/anime/21",
			spoilers: true,
		});
		expect(article.meta.section ?? null).toBeNull();

		let saved = await submit(routes.cms.articles.update.href({ id: article.id }), {
			_method: "PUT",
			title: "Filed",
			slug,
			locale: "en",
			content: "Nowhere now.",
			room: "",
			section: "",
			external_provider: "",
			external_type: "",
			external_id: "",
			external_episode: "",
			external_title: "",
			external_url: "",
		});
		expect(saved.status).toBe(303);

		let cleared = await models.articles.find(article.id);
		expect(cleared?.meta.topics ?? null).toBeNull();
		expect(cleared?.meta.room ?? null).toBeNull();
		expect(cleared?.meta.external_provider ?? null).toBeNull();
		expect(cleared?.meta.external_url ?? null).toBeNull();
		expect(cleared?.meta.spoilers).toBe(false);
	});
});
