/**
 * Router-level tests of the logo on the client forms: what an upload, a typed address and
 * "Remove" each leave a client with, what is refused and where that is said, and every page
 * that shows the result.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { MemoryMediaSafety } from "@sdxc/media-safety/providers/memory";
import { beforeEach, describe, expect, test } from "vitest";

import type { TestApp } from "~/app/test/http";
import type { Fixtures } from "~/app/test/seed";

import { createTestApp } from "~/app/test/http";
import { claimSize, makeMark, pictureForm } from "~/app/test/pictures";
import { authorizeUrl, ORIGIN, seed, signIn } from "~/app/test/seed";
import { passSecondStep } from "~/app/test/two-step";
import { LOGO_MAX_BYTES } from "~/config/pictures";
import en from "~/resources/locales/en";
import routes from "~/routes/web";

const ERRORS = en.admin.clients.form.logo.errors;
const EXTERNAL = "https://cdn.example.net/logo.png";
const FIELDS = {
	name: "Client App",
	description: "A relying party",
	logoUrl: "",
	redirectUri: "https://client.example.com/callback",
	logoutUri: "https://client.example.com/logout",
};
const NEW_FIELDS = {
	...FIELDS,
	name: "Third Party",
	redirectUri: "https://third.example.com/callback",
	logoutUri: "https://third.example.com/logout",
};

let app: TestApp;
let fixtures: Fixtures;
let safety: MemoryMediaSafety;

beforeEach(async () => {
	safety = new MemoryMediaSafety();
	app = await createTestApp({ mediaSafety: safety });
	fixtures = await seed(app);
	await app.models.subjects.update(fixtures.subjectId, { role: "admin" });
	await signIn(app, fixtures);
	await passSecondStep(app, fixtures.subjectId);
});

async function get(path: string): Promise<string> {
	return await (await app.fetch(new Request(`${ORIGIN}${path}`))).text();
}

/** Posts a client form as a browser does, with a logo when `bytes` is given. */
async function post(
	path: string,
	fields: Record<string, string>,
	bytes?: Uint8Array<ArrayBuffer>,
): Promise<Response> {
	let body = pictureForm(fields, bytes && { bytes }, "logo");
	return await app.fetch(
		new Request(`${ORIGIN}${path}`, { method: "POST", body, redirect: "manual" }),
	);
}

/** Saves the seeded client's edit form. */
async function edit(
	fields: Record<string, string> = {},
	bytes?: Uint8Array<ArrayBuffer>,
): Promise<Response> {
	let path = routes.admin.clientEdit.action.href({ clientId: fixtures.clientId });
	return await post(path, { ...FIELDS, ...fields }, bytes);
}

async function stored(): Promise<string[]> {
	return (await app.avatars.list()).objects.map((object) => object.key);
}

async function client() {
	return (await app.models.clients.find(fixtures.clientId))!;
}

/** The logo input's own tag, which carries whether it was refused. */
function logoInput(html: string): string | undefined {
	return html.match(/<input[^>]*name="logo"[^>]*>/)?.[0];
}

describe("editing a client", () => {
	test("stores an upload, replaces it in place, and removes it", async () => {
		let key = `logos/${fixtures.clientId}`;

		expect((await edit({}, await makeMark(60, 20))).status).toBe(303);
		expect(await stored()).toEqual([key]);
		let first = await app.avatars.head(key);
		expect(first?.httpMetadata?.contentType).toBe("image/webp");
		expect((await client()).logo_uploaded_at).not.toBeNull();

		expect((await edit({}, await makeMark(20, 60))).status).toBe(303);
		expect(await stored()).toEqual([key]);
		expect((await app.avatars.head(key))?.etag).not.toBe(first?.etag);

		expect((await edit({ removeLogo: "yes" })).status).toBe(303);
		expect(await stored()).toEqual([]);
		expect(await client()).toMatchObject({ logo_url: null, logo_uploaded_at: null });
	});

	test("keeps an upload when the form is saved without touching it", async () => {
		await edit({}, await makeMark(20, 20));
		let before = (await client()).logo_uploaded_at;

		await edit({ name: "Renamed" });

		expect(await client()).toMatchObject({ name: "Renamed", logo_uploaded_at: before });
		expect(await stored()).toHaveLength(1);
	});

	test("an upload replaces the address, even one still in its field", async () => {
		await edit({ logoUrl: EXTERNAL });
		expect((await client()).logo_url).toBe(EXTERNAL);

		await edit({ logoUrl: EXTERNAL }, await makeMark(20, 20));

		expect((await client()).logo_url).toBeNull();
		expect(await stored()).toHaveLength(1);
	});

	test("a typed address replaces and deletes the upload", async () => {
		await edit({}, await makeMark(20, 20));

		await edit({ logoUrl: EXTERNAL });

		expect(await client()).toMatchObject({ logo_url: EXTERNAL, logo_uploaded_at: null });
		expect(await stored()).toEqual([]);
	});

	test("removing clears an address left in its field, and keeps a new one", async () => {
		await edit({ logoUrl: EXTERNAL });
		await edit({ logoUrl: EXTERNAL, removeLogo: "yes" });
		expect((await client()).logo_url).toBeNull();

		await edit({ logoUrl: EXTERNAL, removeLogo: "yes" });
		expect((await client()).logo_url).toBe(EXTERNAL);
	});

	test("explains a refused logo beside it, keeps what was typed and changes nothing", async () => {
		let files: [keyof typeof ERRORS, Uint8Array<ArrayBuffer>][] = [
			["type", new TextEncoder().encode("<svg/>")],
			["size", new Uint8Array(LOGO_MAX_BYTES + 1)],
			["size", await claimSize(9000, 9000)],
			["damaged", (await makeMark(200, 200)).slice(0, 60)],
		];
		for (let [problem, bytes] of files) {
			let response = await edit({ name: "Typed Name" }, bytes);
			let html = await response.text();

			expect(response.status, problem).toBe(400);
			expect(html).toContain(ERRORS[problem]);
			expect(html).toContain(en.admin.clients.form.invalid);
			expect(logoInput(html)).toContain('aria-invalid="true"');
			expect(html).toContain('value="Typed Name"');
		}
		expect((await client()).name).toBe("Client App");
		expect(await stored()).toEqual([]);
	});

	test("refuses a logo that is known abuse material", async () => {
		safety.matchNext();

		let response = await edit({}, await makeMark(40, 20));

		expect(await response.text()).toContain(ERRORS.matched);
		expect(await stored()).toEqual([]);
	});

	test("shows the stored client again when the file was too large to read", async () => {
		let response = await edit({ name: "Typed Name" }, new Uint8Array(21 * 1024 * 1024));
		let html = await response.text();

		expect(response.status).toBe(400);
		expect(html).toContain(ERRORS.size);
		expect(html).not.toContain(en.admin.clients.form.errors.name);
		expect(html).toContain('value="Client App"');
	});

	test("asks for the logo again when another field was refused", async () => {
		let html = await (await edit({ name: "" }, await makeMark(20, 20))).text();

		expect(html).toContain(ERRORS.again);
		expect(await stored()).toEqual([]);
	});

	test("posts as a form that can carry a file", async () => {
		let html = await get(routes.admin.clientEdit.index.href({ clientId: fixtures.clientId }));

		expect(html).toMatch(/<form[^>]*enctype="multipart\/form-data"/i);
		expect(logoInput(html)).toContain('type="file"');
	});
});

describe("registering a client", () => {
	test("stores its logo and still reveals the secret", async () => {
		let response = await post(
			routes.admin.clientNew.action.href(),
			NEW_FIELDS,
			await makeMark(20, 20),
		);
		let [created] = await app.models.clients.page({ limit: 1, offset: 0 });

		expect(response.status).toBe(200);
		expect(await response.text()).toContain(created!.secret);
		expect(created!.logo_uploaded_at).not.toBeNull();
		expect(await stored()).toEqual([`logos/${created!.id}`]);
	});

	test("registers nothing when the logo is refused", async () => {
		let before = await app.models.clients.query().count();

		let response = await post(
			routes.admin.clientNew.action.href(),
			NEW_FIELDS,
			new TextEncoder().encode("GIF89a"),
		);
		let html = await response.text();

		expect(response.status).toBe(400);
		expect(html).toContain(ERRORS.type);
		expect(html).toContain('value="Third Party"');
		expect(await app.models.clients.query().count()).toBe(before);
		expect(await stored()).toEqual([]);
	});
});

describe("a hosted logo", () => {
	beforeEach(async () => {
		await edit({}, await makeMark(20, 20));
		expect(await stored()).toHaveLength(1);
	});

	test("shows in the admin list, on a person's apps and on the sign-in page", async () => {
		let path = routes.clientLogo.href({ clientId: fixtures.clientId });
		let src = `${path}?v=${(await client()).logo_uploaded_at}`;

		expect(await get(routes.admin.clients.index.href())).toContain(src);
		expect(await get(routes.account.grants.index.href())).toContain(src);

		app.resetCookies();
		expect(await get(authorizeUrl(fixtures).slice(ORIGIN.length))).toContain(src);
	});

	test("is deleted with its client from the client's page", async () => {
		await post(routes.admin.client.action.href({ clientId: fixtures.clientId }), {
			intent: "delete",
		});
		expect(await stored()).toEqual([]);
	});

	test("is deleted with its client from the list", async () => {
		await post(routes.admin.clients.action.href(), {
			intent: "delete",
			clientId: fixtures.clientId,
		});
		expect(await app.models.clients.find(fixtures.clientId)).toBeNull();
		expect(await stored()).toEqual([]);
	});
});
