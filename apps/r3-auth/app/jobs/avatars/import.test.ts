/**
 * Tests of copying a new account's GitHub picture here: what is stored, that a picture the
 * person chose is never replaced, which addresses are never fetched, and that every failure
 * leaves the account showing GitHub's.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { publishModels } from "@sdxc/data-model/testing";
import { Database } from "@sdxc/database-middleware";
import { createJobContext } from "@sdxc/jobs";
import { Log } from "@sdxc/logger";
import { MemoryMediaSafety } from "@sdxc/media-safety/providers/memory";
import { unwrap } from "@sdxc/result";
import { http, HttpResponse } from "msw";
import { setupServer } from "msw/node";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, test } from "vitest";

import type { TestApp } from "~/app/test/http";

import { CurrentMediaSafety } from "~/app/http/middleware/media-safety";
import jobs from "~/app/jobs";
import registry from "~/app/models";
import { createTestApp } from "~/app/test/http";
import { makePicture } from "~/app/test/pictures";

const GITHUB = "https://avatars.githubusercontent.com/u/1?v=4";

/** Answers every address lookup with a public one, so a download reaches its host. */
const RESOLVER = http.get("https://cloudflare-dns.com/dns-query", ({ request }) => {
	let asksA = new URL(request.url).searchParams.get("type") === "A";
	let answer = { name: "avatars.githubusercontent.com", type: 1, TTL: 60, data: "185.199.108.133" };
	return HttpResponse.json({ Status: 0, Answer: asksA ? [answer] : [] });
});

let server = setupServer(RESOLVER);
let app: TestApp;
let picture: Uint8Array<ArrayBuffer>;
let safety: MemoryMediaSafety;

beforeAll(async () => {
	server.listen({ onUnhandledRequest: "error" });
	picture = await makePicture("png", 40, 40);
});
afterEach(() => server.resetHandlers());
afterAll(() => server.close());
beforeEach(async () => {
	app = await createTestApp();
	safety = new MemoryMediaSafety();
});

/** Creates an account as a GitHub sign-up does, with the picture's address it gave. */
async function signUp(avatar = GITHUB): Promise<string> {
	let subject = await app.models.subjects.create({
		display_name: "Octo Cat",
		username: "octocat",
		email_address: "octo@example.com",
		avatar,
	});
	return unwrap(subject).id;
}

/** Answers the download with `respond`, counting how often it is asked for. */
function github(respond: () => Response | Promise<Response>) {
	let calls = { count: 0 };
	server.use(
		http.get("https://avatars.githubusercontent.com/u/1", () => {
			calls.count++;
			return respond();
		}),
	);
	return calls;
}

function served(): Response {
	return new HttpResponse(picture, { headers: { "content-type": "image/png" } });
}

/** Runs the job for an account, as a queue delivery does. */
async function run(subjectId: string): Promise<void> {
	let { default: handler } = await import("~/app/jobs/avatars/import");
	let log = new Log({ kind: "job", sink: () => {} });
	let ctx = createJobContext(jobs.avatars.import, {
		id: "message-1",
		attempts: 1,
		log,
		input: { subjectId },
	});
	ctx.set(Database, app.db, { property: "db" });
	publishModels(ctx, registry, { db: app.db });
	ctx.set(CurrentMediaSafety, safety, { property: "mediaSafety" });
	await log.run(() => handler(ctx));
}

async function stored(): Promise<string[]> {
	return (await app.avatars.list()).objects.map((object) => object.key);
}

/** Checks the account still shows GitHub's picture and nothing was kept. */
async function expectUntouched(subjectId: string, avatar = GITHUB): Promise<void> {
	expect(await app.models.subjects.find(subjectId)).toMatchObject({
		avatar,
		avatar_uploaded_at: null,
	});
	expect(await stored()).toEqual([]);
}

describe("avatars.import", () => {
	test("copies the picture and points the account at it", async () => {
		let id = await signUp();
		github(served);

		await run(id);

		let subject = await app.models.subjects.find(id);
		expect(subject?.avatar).toBe("");
		expect(subject?.avatar_uploaded_at).not.toBeNull();
		expect(await stored()).toEqual([`avatars/${id}`]);
	});

	test("downloads nothing for a person who uploaded a picture first", async () => {
		let id = await signUp();
		let calls = github(served);
		await app.models.subjects.setAvatar(id, { uploadedAt: 7 });

		await run(id);

		expect(calls.count).toBe(0);
		expect((await app.models.subjects.find(id))?.avatar_uploaded_at).toBe(7);
	});

	test("keeps an upload that lands while the download runs", async () => {
		let id = await signUp();
		github(async () => {
			await app.avatars.put(`avatars/${id}`, "theirs");
			await app.models.subjects.setAvatar(id, { uploadedAt: 7 });
			return served();
		});

		await run(id);

		expect(await (await app.avatars.get(`avatars/${id}`))?.text()).toBe("theirs");
		expect((await app.models.subjects.find(id))?.avatar_uploaded_at).toBe(7);
	});

	test("leaves no file when the person removed the picture meanwhile", async () => {
		let id = await signUp();
		github(async () => {
			await app.models.subjects.setAvatar(id, { uploadedAt: null });
			return served();
		});

		await run(id);

		await expectUntouched(id, "");
	});

	test.each([
		"https://example.com/octocat.png",
		"http://avatars.githubusercontent.com/u/1",
		"https://avatars.githubusercontent.com.example.com/u/1",
		"https://avatars.githubusercontent.com:8443/u/1",
		"https://avatars.githubusercontent.com@example.com/u/1",
		"",
	])("never fetches %j", async (avatar) => {
		let id = await signUp(avatar);

		await run(id);

		await expectUntouched(id, avatar);
	});

	test("refuses a redirect to another host", async () => {
		let id = await signUp();
		github(
			() => new HttpResponse(null, { status: 302, headers: { location: "https://example.com/" } }),
		);

		await run(id);

		await expectUntouched(id);
	});

	test("keeps GitHub's address for a file that is not a picture, or is gone", async () => {
		let id = await signUp();

		github(() => HttpResponse.text("nope"));
		await run(id);
		github(() => new HttpResponse(null, { status: 404 }));
		await run(id);

		await expectUntouched(id);
	});

	test("asks to be run again after a failure that may pass", async () => {
		let id = await signUp();
		github(() => new HttpResponse(null, { status: 503 }));

		await expect(run(id)).rejects.toThrow();

		await expectUntouched(id);
	});

	test("keeps nothing of a picture that is known, and tries again when nobody could check", async () => {
		let id = await signUp();
		github(served);
		safety.matchNext().failNext();

		await run(id);
		await expectUntouched(id);
		await expect(run(id)).rejects.toThrow();
		await expectUntouched(id);
	});
});

describe("queueAvatarImport", () => {
	test("resolves and records it when the queue cannot take the job", async () => {
		let { queueAvatarImport } = await import("~/app/services/avatar-import");
		let records: Record<string, unknown>[] = [];
		let log = new Log({ kind: "request", sink: (record) => void records.push(record) });

		await log.run(() => queueAvatarImport({ log }, "subject-1"));

		expect(JSON.stringify(records)).toContain("avatar.import.not_queued");
	});
});
