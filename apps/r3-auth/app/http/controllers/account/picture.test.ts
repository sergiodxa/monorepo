/**
 * Tests of a picture while it waits for its check: its owner sees it at once, everyone else keeps
 * the one before it, and a job shows it to all or deletes it, whatever its owner did meanwhile.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { publishModels } from "@sdxc/data-model/testing";
import { Database } from "@sdxc/database-middleware";
import { createJobContext, Job } from "@sdxc/jobs";
import { Log } from "@sdxc/logger";
import { MemoryMediaSafety } from "@sdxc/media-safety/providers/memory";
import { beforeEach, describe, expect, test } from "vitest";

import type { TestApp } from "~/app/test/http";
import type { Fixtures } from "~/app/test/seed";

import { CurrentMediaSafety } from "~/app/http/middleware/media-safety";
import jobs from "~/app/jobs";
import registry from "~/app/models";
import { createTestApp } from "~/app/test/http";
import { makePicture, pictureForm } from "~/app/test/pictures";
import { ORIGIN, seed, signIn } from "~/app/test/seed";
import en from "~/resources/locales/en";
import routes from "~/routes/web";

const NAMES = { displayName: "Jane Doe", username: "jane" };
const EDIT = routes.account.profileEdit.action.href();
const OWN = routes.account.picture.href();

let app: TestApp;
let fixtures: Fixtures;
let safety: MemoryMediaSafety;

beforeEach(async () => {
	safety = new MemoryMediaSafety();
	app = await createTestApp({ mediaSafety: safety });
	fixtures = await seed(app);
	await signIn(app, fixtures);
});

async function get(path: string): Promise<Response> {
	return await app.fetch(new Request(`${ORIGIN}${path}`, { redirect: "manual" }));
}

async function upload(bytes: Uint8Array<ArrayBuffer>): Promise<number> {
	let body = pictureForm(NAMES, { bytes });
	let response = await app.fetch(
		new Request(`${ORIGIN}${EDIT}`, { method: "POST", body, redirect: "manual" }),
	);
	expect(response.status).toBe(303);
	return (await subject()).avatar_waiting_at!;
}

async function subject() {
	return (await app.models.subjects.find(fixtures.subjectId))!;
}

async function stored(): Promise<string[]> {
	return (await app.avatars.list()).objects.map((object) => object.key);
}

/** Runs the check of one upload, as a queue delivery does. */
async function check(uploadedAt: number): Promise<void> {
	let { default: handler } = await import("~/app/jobs/avatars/check");
	let log = new Log({ kind: "job", sink: () => {} });
	let ctx = createJobContext(jobs.avatars.check, {
		id: "message-1",
		attempts: 1,
		log,
		input: { subjectId: fixtures.subjectId, uploadedAt },
	});
	ctx.set(Database, app.db, { property: "db" });
	publishModels(ctx, registry, { db: app.db });
	ctx.set(CurrentMediaSafety, safety, { property: "mediaSafety" });
	await log.run(async () => await handler(ctx));
}

const KEY = () => `avatars/${fixtures.subjectId}`;

describe("a picture that waits", () => {
	test("is seen by its owner alone, without the form asking the service", async () => {
		let before = await (await get("/user/jane/avatar")).text();
		await upload(await makePicture("png", 30, 30));

		expect(safety.scans).toHaveLength(0);
		expect(await stored()).not.toContain(KEY());
		expect(await (await get("/user/jane/avatar")).text()).toBe(before);

		let own = await get(OWN);
		expect(own.headers.get("content-type")).toBe("image/webp");
		expect(own.headers.get("cache-control")).toBe("private, no-store");

		let profile = await (await get(routes.account.profile.href())).text();
		expect(profile).toContain(`src="${OWN}?v=`);
		expect(profile).toContain(en.picture.waiting.title);
	});

	test("is not served to someone signed out", async () => {
		await upload(await makePicture("png", 30, 30));
		let stranger = await createTestApp({ mediaSafety: safety });

		let response = await stranger.fetch(new Request(`${ORIGIN}${OWN}`, { redirect: "manual" }));

		expect(response.headers.get("content-type") ?? "").not.toContain("image");
	});

	test("goes with a removal", async () => {
		let uploadedAt = await upload(await makePicture("png", 30, 30));
		let body = pictureForm({ ...NAMES, removePicture: "yes" });
		await app.fetch(new Request(`${ORIGIN}${EDIT}`, { method: "POST", body, redirect: "manual" }));

		expect(await stored()).toEqual([]);
		await check(uploadedAt);
		expect(await stored()).toEqual([]);
		expect(await subject()).toMatchObject({ avatar_uploaded_at: null, avatar_waiting_at: null });
	});
});

describe("the check", () => {
	test("reads the file as it was sent, and then shows the picture to everyone", async () => {
		let file = await makePicture("jpeg", 300, 200);
		let uploadedAt = await upload(file);
		await check(uploadedAt);

		let [scanned] = safety.scans as Blob[];
		expect(new Uint8Array(await scanned!.arrayBuffer())).toEqual(new Uint8Array(file));
		expect(await stored()).toEqual([KEY()]);
		expect(await subject()).toMatchObject({
			avatar: "",
			avatar_uploaded_at: uploadedAt,
			avatar_waiting_at: null,
		});
		expect((await get(OWN)).headers.get("location")).toContain("/user/jane/avatar?v=");
	});

	test("deletes a match, keeps the picture before it, and tells its owner until they act", async () => {
		await check(await upload(await makePicture("png", 30, 30)));
		let before = await subject();
		safety.matchNext();
		await check(await upload(await makePicture("jpeg", 30, 30)));

		expect(await stored()).toEqual([KEY()]);
		expect((await subject()).avatar_uploaded_at).toBe(before.avatar_uploaded_at);
		let profile = async () => await (await get(routes.account.profile.href())).text();
		expect(await profile()).toContain(en.picture.refused.title);
		expect(await (await get(EDIT)).text()).toContain(en.picture.errors.matched);

		let body = pictureForm(NAMES);
		await app.fetch(new Request(`${ORIGIN}${EDIT}`, { method: "POST", body, redirect: "manual" }));
		expect(await profile()).not.toContain(en.picture.refused.title);
	});

	test("leaves the picture waiting when the service cannot answer", async () => {
		safety.failNext("unavailable");
		let uploadedAt = await upload(await makePicture("png", 30, 30));

		await expect(check(uploadedAt)).rejects.toBeInstanceOf(Job.Retry);

		expect((await subject()).avatar_waiting_at).toBe(uploadedAt);
		expect(await stored()).not.toContain(KEY());
		await check(uploadedAt);
		expect(await stored()).toEqual([KEY()]);
	});

	test("leaves alone an upload that a newer one replaced", async () => {
		let first = await upload(await makePicture("png", 30, 30));
		await new Promise((resolve) => setTimeout(resolve, 5));
		let second = await upload(await makePicture("jpeg", 30, 30));

		await check(first);

		expect(safety.scans).toHaveLength(0);
		expect((await subject()).avatar_waiting_at).toBe(second);
		expect((await get(OWN)).headers.get("content-type")).toBe("image/webp");
	});
});

test("finds the pictures whose check was lost", async () => {
	let uploadedAt = await upload(await makePicture("png", 30, 30));
	let { subjects } = app.models;

	expect(await subjects.withAvatarWaitingSince(uploadedAt - 1)).toEqual([]);
	expect(await subjects.withAvatarWaitingSince(uploadedAt)).toHaveLength(1);
});
