/**
 * Router-level tests of changing an account's picture on the profile and onboarding forms:
 * what is stored and replaced, what is refused and where that is said, and that everything
 * else typed on the form survives a refusal.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { MemoryMediaSafety } from "@sdxc/media-safety/providers/memory";
import { unwrap } from "@sdxc/result";
import { beforeEach, describe, expect, test } from "vitest";

import type { TestApp } from "~/app/test/http";
import type { Fixtures, TokenSet } from "~/app/test/seed";

import { createTestApp } from "~/app/test/http";
import { postForm } from "~/app/test/passkeys";
import { claimSize, makePicture, pictureForm } from "~/app/test/pictures";
import { authorizeUrl, exchangeCode, ORIGIN, seed, signIn, submitSignIn } from "~/app/test/seed";
import { ISSUER_HOST } from "~/config/oidc";
import { PICTURE_MAX_BYTES } from "~/config/pictures";
import en from "~/resources/locales/en";
import routes from "~/routes/web";

const NAMES = { displayName: "Jane Doe", username: "jane" };
const EDIT = routes.account.profileEdit.action.href();

const ACTION = routes.onboarding.action.href();
const ADDRESS = "newcomer@example.com";

let app: TestApp;
let fixtures: Fixtures;
let safety: MemoryMediaSafety;

beforeEach(async () => {
	safety = new MemoryMediaSafety();
	app = await createTestApp({ mediaSafety: safety });
	fixtures = await seed(app);
});

async function post(path: string, body: FormData): Promise<Response> {
	return await app.fetch(
		new Request(`${ORIGIN}${path}`, { method: "POST", body, redirect: "manual" }),
	);
}

async function stored(): Promise<string[]> {
	return (await app.avatars.list()).objects.map((object) => object.key);
}

async function subject() {
	return (await app.models.subjects.find(fixtures.subjectId))!;
}

/** The picture input's own tag, which carries whether it was refused. */
function pictureInput(html: string): string | undefined {
	return html.match(/<input[^>]*name="picture"[^>]*>/)?.[0];
}

describe("the profile form", () => {
	beforeEach(async () => void (await signIn(app, fixtures)));

	test("keeps a picture hosted elsewhere until it is changed", async () => {
		let response = await post(EDIT, pictureForm({ ...NAMES, displayName: "Jane R." }));

		expect(response.status).toBe(303);
		expect(await subject()).toMatchObject({
			display_name: "Jane R.",
			avatar: "https://example.com/jane.png",
			avatar_uploaded_at: null,
		});
		expect(await stored()).toEqual([]);
	});

	test("stores an upload, replaces it in place, and removes it", async () => {
		let red = await makePicture("png", 300, 200);
		let blue = await makePicture("jpeg", 200, 300, [10, 20, 220]);

		expect((await post(EDIT, pictureForm(NAMES, { bytes: red }))).status).toBe(303);
		let key = `avatars/${fixtures.subjectId}`;
		expect(await stored()).toEqual([key]);
		let first = await app.avatars.head(key);
		expect(first?.httpMetadata?.contentType).toBe("image/webp");
		expect((await subject()).avatar).toBe("");
		expect((await subject()).avatar_uploaded_at).not.toBeNull();

		expect((await post(EDIT, pictureForm(NAMES, { bytes: blue }))).status).toBe(303);
		expect(await stored()).toEqual([key]);
		expect((await app.avatars.head(key))?.etag).not.toBe(first?.etag);

		expect((await post(EDIT, pictureForm({ ...NAMES, removePicture: "yes" }))).status).toBe(303);
		expect(await stored()).toEqual([]);
		expect(await subject()).toMatchObject({ avatar: "", avatar_uploaded_at: null });
	});

	test("checks the file as it was sent, and stores nothing of one that is known", async () => {
		let picture = await makePicture("jpeg", 300, 200);
		safety.matchNext();

		let response = await post(
			EDIT,
			pictureForm({ ...NAMES, displayName: "J." }, { bytes: picture }),
		);

		let [scanned] = safety.scans as Blob[];
		expect(safety.scans).toHaveLength(1);
		expect(scanned?.type).toBe("image/jpeg");
		expect(new Uint8Array(await scanned!.arrayBuffer())).toEqual(new Uint8Array(picture));
		let html = await response.text();
		expect(html).toContain(en.picture.errors.matched);
		expect(html).toContain('value="J."');
		expect(await stored()).toEqual([]);
		expect(await subject()).toMatchObject({ display_name: "Jane Doe", avatar_uploaded_at: null });
	});

	test("stores nothing that could not be checked, and says whether to try again", async () => {
		let picture = await makePicture("png", 30, 30);
		safety.failNext("unavailable").failNext("invalid_media");

		for (let problem of ["unchecked", "damaged"] as const) {
			let response = await post(EDIT, pictureForm(NAMES, { bytes: picture }));
			expect(await response.text()).toContain(en.picture.errors[problem]);
		}
		expect(await stored()).toEqual([]);
	});

	test("removes a picture hosted elsewhere", async () => {
		await postForm(app, EDIT, { ...NAMES, removePicture: "yes" });

		expect(await subject()).toMatchObject({ avatar: "", avatar_uploaded_at: null });
	});

	test("offers to remove only a picture there is", async () => {
		let page = async () => await (await app.fetch(new Request(`${ORIGIN}${EDIT}`))).text();
		expect(await page()).toContain('name="removePicture"');

		await app.models.subjects.setAvatar(fixtures.subjectId, { uploadedAt: null });
		expect(await page()).not.toContain('name="removePicture"');
	});

	test("says what the two names are for", async () => {
		let html = await (await app.fetch(new Request(`${ORIGIN}${EDIT}`))).text();
		let username = html.match(/<input[^>]*name="username"[^>]*>/)?.[0];
		let describedBy = username?.match(/aria-describedby="([^"]+)"/)?.[1];

		expect(html).toContain("You can share it with someone else.");
		expect(html).toMatch(new RegExp(`id="${describedBy}"[^>]*>A name only you have`));
	});

	test.each([
		["an oversized file", () => new Uint8Array(PICTURE_MAX_BYTES + 1), en.picture.errors.size],
		["a form cut off", () => new Uint8Array(21 * 1024 * 1024), en.picture.errors.size],
		["too many pixels", () => claimSize(5000, 5000), en.picture.errors.size],
		[
			"a text named photo.png",
			() => new TextEncoder().encode("<script>alert(1)</script>"),
			en.picture.errors.type,
		],
	])("refuses %s beside the picture, storing nothing", async (_case, make, message) => {
		let file = { bytes: await make(), name: "photo.png", type: "image/png" };

		let response = await post(EDIT, pictureForm({ ...NAMES, username: "janet" }, file));
		let html = await response.text();

		expect(response.status).toBe(400);
		expect(html).toContain(message);
		expect(pictureInput(html)).toContain('aria-invalid="true"');
		expect(await stored()).toEqual([]);
		expect((await subject()).username).toBe("jane");
	});

	test("keeps the names typed when the picture is refused", async () => {
		let file = { bytes: new TextEncoder().encode("nope") };

		let html = await (
			await post(EDIT, pictureForm({ displayName: "Janet", username: "janet" }, file))
		).text();

		expect(html).toContain('value="Janet"');
		expect(html).toContain('value="janet"');
	});

	test("asks for the picture again when a name was refused, storing nothing", async () => {
		let file = { bytes: await makePicture("png", 20, 20) };
		unwrap(
			await app.models.subjects.create({
				display_name: "Ada",
				username: "ada",
				avatar: "",
				email_address: "ada@example.com",
			}),
		);

		for (let names of [
			{ displayName: "", username: "jane" },
			{ displayName: "Jane", username: "ada" },
		]) {
			let response = await post(EDIT, pictureForm(names, file));
			expect(response.status).toBe(400);
			expect(await response.text()).toContain(en.picture.errors.again);
		}
		expect(await stored()).toEqual([]);
	});
});

describe("what apps are told", () => {
	test.each([
		["a hosted picture", 1234],
		["no picture", null],
	])("is this server's address for %s", async (_case, uploadedAt) => {
		await app.models.subjects.setAvatar(fixtures.subjectId, { uploadedAt });

		await app.fetch(new Request(authorizeUrl(fixtures, { scope: "openid profile" })));
		let answer = (await submitSignIn(app)).headers.get("location") ?? "";
		let code = new URL(answer).searchParams.get("code") ?? "";
		let tokens = (await (await exchangeCode(app, fixtures, { code })).json()) as TokenSet;
		let userinfo = await app.fetch(
			new Request(`${ORIGIN}${routes.userinfo.href()}`, {
				headers: { authorization: `Bearer ${tokens.access_token}` },
			}),
		);
		let idToken = JSON.parse(
			Buffer.from(tokens.id_token.split(".")[1]!, "base64url").toString(),
		) as { picture?: string };

		let subject = (await app.models.subjects.find(fixtures.subjectId))!;
		let path = `/user/jane/avatar?v=${uploadedAt ?? subject.updated_at}`;
		expect(await userinfo.json()).toMatchObject({ picture: `${ISSUER_HOST}${path}` });
		expect(idToken.picture).toBe(`${ISSUER_HOST}${path}`);
	});
});

describe("the profile form's limit", () => {
	test("counts uploads, and leaves a form without one alone", async () => {
		app = await createTestApp({ limits: { login: 2 } });
		fixtures = await seed(app);
		await signIn(app, fixtures);
		let file = { bytes: await makePicture("png", 20, 20) };

		let statuses: number[] = [];
		for (let round = 0; round < 3; round++) {
			statuses.push((await post(EDIT, pictureForm(NAMES, file))).status);
		}

		expect(statuses.at(-1)).toBe(429);
		expect((await post(EDIT, pictureForm(NAMES))).status).toBe(303);
	});
});

describe("onboarding", () => {
	beforeEach(async () => {
		await app.fetch(new Request(authorizeUrl(fixtures), { redirect: "manual" }));
		await postForm(app, routes.emailCode.request.href(), { email: ADDRESS });
		let code = app.mail.messages.at(-1)?.subject.match(/[0-9]{6}/)?.[0] ?? "";
		await postForm(app, routes.emailCode.verify.action.href(), { code });
		await postForm(app, routes.passkeyOffer.action.href(), { intent: "skip" });
	});

	async function newcomer() {
		return (await app.models.subjects.findByEmail(ADDRESS))!;
	}

	test("shows the default picture, with nothing to remove", async () => {
		let html = await (await app.fetch(new Request(`${ORIGIN}${ACTION}`))).text();

		expect(pictureInput(html)).toContain('type="file"');
		expect(html).toContain('src="/user/newcomer/avatar?v=');
		expect(html).not.toContain('name="removePicture"');
	});

	test("moves on without a picture", async () => {
		let response = await post(ACTION, pictureForm({ displayName: "", username: "" }));

		expect(response.headers.get("location")).toContain("code=");
		expect((await newcomer()).avatar_uploaded_at).toBeNull();
		expect(await stored()).toEqual([]);
	});

	test("stores a picture with the names", async () => {
		let file = { bytes: await makePicture("jpeg", 60, 60) };

		let response = await post(ACTION, pictureForm({ displayName: "Ada", username: "ada" }, file));

		expect(response.headers.get("location")).toContain("code=");
		let { id, ...person } = await newcomer();
		expect(person).toMatchObject({ display_name: "Ada", username: "ada", avatar: "" });
		expect(person.avatar_uploaded_at).not.toBeNull();
		expect(await stored()).toEqual([`avatars/${id}`]);
	});

	test.each([
		["a wrong file", () => new TextEncoder().encode("nope"), en.picture.errors.type],
		["a file cut off", () => new Uint8Array(21 * 1024 * 1024), en.picture.errors.size],
	])("stays on the form after %s", async (_case, make, message) => {
		let response = await post(ACTION, pictureForm({ username: "ada" }, { bytes: make() }));

		expect(response.status).toBe(400);
		expect(await response.text()).toContain(message);
		expect((await newcomer()).username).toBe("newcomer");
	});

	test("asks for the picture again when the username was taken", async () => {
		let file = { bytes: await makePicture("png", 20, 20) };

		let response = await post(ACTION, pictureForm({ displayName: "", username: "jane" }, file));
		let html = await response.text();

		expect(response.status).toBe(400);
		expect(html).toContain(en.onboarding.errors.usernameTaken);
		expect(html).toContain(en.picture.errors.again);
		expect(await stored()).toEqual([]);
	});

	test("may show a picture hosted elsewhere, from its own host alone", async () => {
		await app.models.subjects.update((await newcomer()).id, {
			avatar: "https://avatars.githubusercontent.com/u/1",
		});

		let response = await app.fetch(new Request(`${ORIGIN}${ACTION}`));
		let policy = response.headers.get("content-security-policy") ?? "";
		let images = policy.split(";").find((directive) => directive.trim().startsWith("img-src"));

		expect(images).toContain("https://avatars.githubusercontent.com");
		expect(images?.split(" ")).not.toContain("https:");
	});
});
