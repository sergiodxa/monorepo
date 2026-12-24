/**
 * Tests the stories CMS through the real router, D1 and R2, signed in as the author: a story
 * cannot be published before it has a cover, the uploaded cover is served from the bucket and
 * shown on the story page, a chapter scheduled later stays off the page until its time, a
 * character the import found awaits review until the author saves their profile, and a
 * character's uploaded picture shows on their card.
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
import { MAX_IMAGE_BYTES } from "~/app/models/story-images";
import { importManuscript } from "~/app/services/stories/import";
import { readManuscript } from "~/app/services/stories/manuscript";
import { migratedDatabase } from "~/app/test/d1";
import { bindModels } from "~/app/test/models";
import { seedAdmin, signedInCookie } from "~/app/test/session";
import routes from "~/routes/web";

/** A slug only this file's story uses. */
const SLUG = `story-${generateUUID().slice(0, 8)}`;

/** A one-pixel PNG, the smallest real image the upload accepts. */
const PIXEL = Uint8Array.from(
	atob(
		"iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==",
	),
	(char) => char.charCodeAt(0),
);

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
	let story = unwrap(await models.stories.create({ slug: SLUG, title: "A Test Story" }));
	storyId = story.id;
	let manuscript = unwrap(
		readManuscript(
			'# Chapter One - Part: Opening\n\nFirst.\n\n{% .pansy %}\n"Hello."\n\n# Chapter Two - Part: Later\n\nSecond.\n',
		),
	);
	unwrap(await importManuscript(models, story, manuscript));
});

describe("the stories CMS", () => {
	test("refuses to publish a story without a cover", async () => {
		let refused = await submit(routes.cms.storyPublish.href({ id: storyId }), { through: "1" });
		expect(refused.status).toBe(422);
		expect(await refused.text()).toContain("Upload a cover before publishing");
		expect((await fetchPath(routes.story.href({ story: SLUG }))).status).toBe(404);
	});

	test("serves an uploaded cover and shows it on the published story", async () => {
		let uploaded = await submit(routes.cms.storyCover.href({ id: storyId }), {
			image: new File([PIXEL], "cover.png", { type: "image/png" }),
			alt: "A green cover",
			credit: "",
		});
		expect(uploaded.status).toBe(303);
		let story = await bindModels(db).stories.find(storyId);
		let cover = await bindModels(db).storyImages.find(story!.cover_id!);
		expect(cover).toMatchObject({ width: 1, height: 1, alt: "A green cover" });

		let media = await fetchPath(`/media/${cover!.key}`);
		expect(media.headers.get("content-type")).toBe("image/png");
		expect(new Uint8Array(await media.arrayBuffer())).toEqual(PIXEL);

		let published = await submit(routes.cms.storyPublish.href({ id: storyId }), { through: "1" });
		expect(published.status).toBe(303);
		let page = await (await fetchPath(routes.story.href({ story: SLUG }))).text();
		expect(page).toContain(`src="/media/${cover!.key}"`);
		expect(page).toContain("Opening");
	});

	test("saves a new description and credit for the cover when no file is chosen", async () => {
		let before = await bindModels(db).stories.find(storyId);
		let saved = await submit(routes.cms.storyCover.href({ id: storyId }), {
			image: new File([], "", { type: "application/octet-stream" }),
			alt: "Two students by a castle window",
			credit: "Sergio",
		});
		expect(saved.status).toBe(303);
		let after = await bindModels(db).stories.find(storyId);
		expect(after?.cover_id).toBe(before?.cover_id);
		let cover = await bindModels(db).storyImages.find(after?.cover_id ?? "");
		expect(cover).toMatchObject({ alt: "Two students by a castle window", credit: "Sergio" });

		let page = routes.cms.stories.edit.href({ id: storyId });
		let html = await (await fetchPath(page, { headers: { cookie } })).text();
		expect(html).toContain('value="Two students by a castle window"');
	});

	test("refuses a file that is not an image", async () => {
		let refused = await submit(routes.cms.storyCover.href({ id: storyId }), {
			image: new File(["not an image"], "cover.png", { type: "image/png" }),
			alt: "Text",
		});
		expect(refused.status).toBe(422);
		expect(await refused.text()).toContain("not a JPEG, PNG or WebP");
	});

	/** Regression: the form reader stopped at 2 MB, so a larger image never reached its own check. */
	test("takes a cover of up to 10 MB, and explains itself past that", async () => {
		let form = routes.cms.storyCover.href({ id: storyId });
		let padded = (bytes: number) => {
			let content = new Uint8Array(bytes);
			content.set(PIXEL);
			return new File([content], "cover.png", { type: "image/png" });
		};

		let taken = await submit(form, { image: padded(MAX_IMAGE_BYTES), alt: "A large cover" });
		expect(taken.status).toBe(303);
		let story = await bindModels(db).stories.find(storyId);
		let cover = await bindModels(db).storyImages.find(story?.cover_id ?? "");
		expect(cover).toMatchObject({ alt: "A large cover" });

		let refused = await submit(form, { image: padded(MAX_IMAGE_BYTES + 1), alt: "Too large" });
		expect(refused.status).toBe(422);
		expect(await refused.text()).toContain("The image is over 10 MB.");
	});

	test("lists a character the import found as awaiting review until their profile is saved", async () => {
		let cast = routes.cms.characters.index.href({ storyId });
		let before = await (await fetchPath(cast, { headers: { cookie } })).text();
		expect(before).toContain("Pansy");
		expect(before).toContain("To review");

		let pansy = await bindModels(db).storyCharacters.findBy({ story_id: storyId, slug: "pansy" });
		expect(pansy).not.toBeNull();
		let saved = await submit(routes.cms.characters.update.href({ storyId, id: pansy?.id ?? "" }), {
			_method: "PUT",
			name: "Pansy Parkinson",
			tagline: "Slytherin",
			bio: "Dracaena's roommate.",
		});
		expect(saved.status).toBe(303);

		let after = await (await fetchPath(cast, { headers: { cookie } })).text();
		expect(after).toContain("Pansy Parkinson");
		expect(after).not.toContain("To review");
	});

	test("gives a character an uploaded picture, shown on their card in the chapter", async () => {
		let pansy = await bindModels(db).storyCharacters.findBy({ story_id: storyId, slug: "pansy" });
		let uploaded = await submit(routes.cms.characterImage.href({ storyId, id: pansy?.id ?? "" }), {
			image: new File([PIXEL], "pansy.png", { type: "image/png" }),
			alt: "",
			credit: "",
		});
		expect(uploaded.status).toBe(303);
		let saved = await bindModels(db).storyCharacters.find(pansy?.id ?? "");
		let picture = await bindModels(db).storyImages.find(saved?.image_id ?? "");
		expect(picture).toMatchObject({ width: 1, height: 1 });

		let chapter = await fetchPath(routes.chapter.href({ story: SLUG, chapter: "1-opening" }));
		let html = await chapter.text();
		expect(chapter.status, html.slice(0, 200)).toBe(200);
		expect(html.match(/<img[^>]*portrait[^>]*>/)?.[0]).toContain(`src="/media/${picture!.key}"`);
	});

	test("keeps a scheduled chapter off the story page until its time", async () => {
		let scheduled = await submit(routes.cms.storyPublish.href({ id: storyId }), {
			through: "2",
			at: "2999-01-01T09:00",
			offset: "0",
		});
		expect(scheduled.status).toBe(303);
		let response = await fetchPath(routes.story.href({ story: SLUG }));
		expect(await response.text()).not.toContain("Later");
	});

	test("show the publish fields only while a chapter is still a draft", async () => {
		let page = routes.cms.stories.edit.href({ id: storyId });
		let html = await (await fetchPath(page, { headers: { cookie } })).text();
		expect(html).toContain("Every chapter is published or scheduled.");
		expect(html).not.toContain('id="publish-through"');
	});
});
