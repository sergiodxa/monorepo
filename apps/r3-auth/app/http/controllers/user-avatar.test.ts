/**
 * Router-level tests of the public picture address: the hosted file and its revalidation, the
 * redirect for a picture hosted elsewhere, the drawing for a person without one, and what each
 * answer tells the sites that show it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { beforeEach, describe, expect, test } from "vitest";

import type { TestApp } from "~/app/test/http";
import type { Fixtures } from "~/app/test/seed";

import { createTestApp } from "~/app/test/http";
import { ORIGIN, seed } from "~/app/test/seed";
import routes from "~/routes/web";

const BYTES = new Uint8Array([1, 2, 3]);

let app: TestApp;
let fixtures: Fixtures;

beforeEach(async () => {
	app = await createTestApp();
	fixtures = await seed(app);
});

/** Asks for a person's picture, as an app showing it does. */
async function picture(username: string, headers: Record<string, string> = {}): Promise<Response> {
	let path = routes.userAvatar.href({ username });
	return await app.fetch(new Request(`${ORIGIN}${path}`, { headers, redirect: "manual" }));
}

/** Gives the seeded person a hosted picture. */
async function host(): Promise<void> {
	await app.avatars.put(`avatars/${fixtures.subjectId}`, BYTES);
	await app.models.subjects.setAvatar(fixtures.subjectId, { uploadedAt: 1 });
}

/** Checks what every picture answer promises the sites that show it. */
function expectPublic(response: Response): void {
	expect(response.headers.get("cache-control")).toBe("public, max-age=300");
	expect(response.headers.get("cloudflare-cdn-cache-control")).toBe("public, max-age=86400");
	expect(response.headers.get("cache-tag")).toBe(`picture:${fixtures.subjectId}`);
	expect(response.headers.get("cross-origin-resource-policy")).toBe("cross-origin");
	expect(response.headers.get("x-content-type-options")).toBe("nosniff");
	expect(response.headers.has("set-cookie")).toBe(false);
}

describe("GET /user/:username/avatar", () => {
	test("serves the hosted picture", async () => {
		await host();

		let response = await picture("jane");

		expect(response.status).toBe(200);
		expect(response.headers.get("content-type")).toBe("image/webp");
		expect(new Uint8Array(await response.arrayBuffer())).toEqual(BYTES);
		expectPublic(response);
	});

	test("answers 304 while the reader's copy is current, and the new file after", async () => {
		await host();
		let etag = (await picture("jane")).headers.get("etag")!;

		let same = await picture("jane", { "if-none-match": etag });
		expect(same.status).toBe(304);
		expect(await same.text()).toBe("");

		await app.avatars.put(`avatars/${fixtures.subjectId}`, new Uint8Array([9]));
		expect((await picture("jane", { "if-none-match": etag })).status).toBe(200);
	});

	test("lets a browser keep the version it asks for, until another one is uploaded", async () => {
		await host();
		let path = routes.userAvatar.href({ username: "jane" });
		let ask = (v: string) => app.fetch(new Request(`${ORIGIN}${path}?v=${v}`));

		let kept = "public, max-age=31536000, immutable";
		expect((await ask("1")).headers.get("cache-control")).toBe(kept);
		expectPublic(await ask("2"));

		await app.models.subjects.setAvatar(fixtures.subjectId, { uploadedAt: 2 });
		expectPublic(await ask("1"));
		expect((await ask("2")).headers.get("cache-control")).toBe(kept);
	});

	test("redirects to a picture hosted elsewhere", async () => {
		let response = await picture("jane");

		expect(response.status).toBe(302);
		expect(response.headers.get("location")).toBe("https://example.com/jane.png");
		expectPublic(response);
	});

	test("draws a gradient for a person without a picture", async () => {
		await app.models.subjects.setAvatar(fixtures.subjectId, { uploadedAt: null });

		let response = await picture("jane");
		let drawing = await response.text();

		expect(response.status).toBe(200);
		expect(response.headers.get("content-type")).toBe("image/svg+xml");
		expect(response.headers.get("content-security-policy")).toBe("default-src 'none'");
		expect(drawing).toMatch(/^<svg/);
		expect(drawing).toContain("<radialGradient");
		expectPublic(response);

		let etag = response.headers.get("etag")!;
		expect((await picture("jane", { "if-none-match": etag })).status).toBe(304);
	});

	test.each(["http://example.com/jane.png", "javascript:alert(1)"])(
		"draws the gradient instead of sending a reader to %s",
		async (avatar) => {
			await app.models.subjects.update(fixtures.subjectId, { avatar });

			expect((await picture("jane")).headers.get("content-type")).toBe("image/svg+xml");
		},
	);

	test("draws the gradient while the stored file is missing", async () => {
		await app.models.subjects.setAvatar(fixtures.subjectId, { uploadedAt: 1 });

		expect((await picture("jane")).headers.get("content-type")).toBe("image/svg+xml");
	});

	test.each(["nobody", "JANE", "jane' OR 1=1 --", "a/b"])("answers 404 for %s", async (name) => {
		expect((await picture(name)).status).toBe(404);
	});
});
