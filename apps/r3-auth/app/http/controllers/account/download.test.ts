/**
 * Tests of downloading a person's data: that the file has what this server stores about them and
 * nobody else, that no secret is in it, and that it takes a recent sign-in.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { beforeEach, describe, expect, test, vi, afterEach } from "vitest";

import type { AccountData } from "~/app/services/account-data";
import type { TestApp } from "~/app/test/http";
import type { Fixtures } from "~/app/test/seed";

import { createTestApp } from "~/app/test/http";
import { postForm } from "~/app/test/passkeys";
import { EMAIL, ORIGIN, PASSWORD, seed, signIn } from "~/app/test/seed";
import { enrolAuthenticator, passSecondStep } from "~/app/test/two-step";
import routes from "~/routes/web";

const PAGE = routes.account.download.index.href();
const MINUTE = 60 * 1000;

let app: TestApp;
let fixtures: Fixtures;

beforeEach(async () => {
	vi.useFakeTimers({ toFake: ["Date"] });
	app = await createTestApp();
	fixtures = await seed(app);
	await signIn(app, fixtures);
});

afterEach(() => vi.useRealTimers());

/** Opens the page as the current browser, unfollowed. */
async function open(): Promise<Response> {
	return await app.fetch(new Request(new URL(PAGE, ORIGIN), { redirect: "manual" }));
}

/** Downloads the file and reads its entries, which are stored without compression. */
async function download(): Promise<{ raw: string; files: Map<string, Uint8Array> }> {
	let response = await postForm(app, PAGE, {});
	expect(response.status).toBe(200);
	let bytes = new Uint8Array(await response.arrayBuffer());
	let view = new DataView(bytes.buffer);
	let files = new Map<string, Uint8Array>();
	let at = 0;
	while (view.getUint32(at, true) === 0x04034b50) {
		let size = view.getUint32(at + 18, true);
		let nameEnd = at + 30 + view.getUint16(at + 26, true);
		let start = nameEnd + view.getUint16(at + 28, true);
		files.set(
			new TextDecoder().decode(bytes.subarray(at + 30, nameEnd)),
			bytes.slice(start, start + size),
		);
		at = start + size;
	}
	return { raw: new TextDecoder().decode(bytes), files };
}

/** The data in a downloaded file. */
function read(files: Map<string, Uint8Array>): AccountData {
	return JSON.parse(new TextDecoder().decode(files.get("account.json"))) as AccountData;
}

describe("downloading a person's data", () => {
	test("is offered on the profile and before deleting the account", async () => {
		let profile = await app.fetch(new Request(`${ORIGIN}${routes.account.profile.href()}`));
		let deleting = await app.fetch(new Request(`${ORIGIN}${routes.account.delete.index.href()}`));

		expect(await profile.text()).toContain(`href="${PAGE}"`);
		expect(await deleting.text()).toContain(`href="${PAGE}"`);
		expect((await open()).status).toBe(200);
	});

	test("answers with a file that no cache keeps", async () => {
		let response = await postForm(app, PAGE, {});

		expect(response.headers.get("Content-Type")).toBe("application/zip");
		expect(response.headers.get("Content-Disposition")).toBe(
			`attachment; filename="auth-data-${new Date().toISOString().slice(0, 10)}.zip"`,
		);
		expect(response.headers.get("Cache-Control")).toBe("private, no-store");
	});

	test("has what is stored about the person", async () => {
		let now = Date.now();
		let { subjectId, clientId } = fixtures;
		await app.models.emailChanges.record(subjectId, "old@example.com", now, now);
		await app.models.grants.create({ subject_id: subjectId, client_id: clientId });

		let data = read((await download()).files);

		expect(data.profile).toMatchObject({
			id: subjectId,
			name: "Jane Doe",
			username: "jane",
			email: EMAIL,
			pictureUrl: "https://example.com/jane.png",
		});
		expect(data.previousEmails).toMatchObject([{ address: "old@example.com" }]);
		expect(data.signIn.password?.createdAt).toEqual(expect.any(String));
		expect(data.signIn.twoStep).toBeNull();
		expect(data.sessions.length).toBeGreaterThan(0);
		expect(data.apps).toMatchObject([{ id: clientId, name: "Client App" }]);
	});

	test("has the picture this server hosts", async () => {
		await app.avatars.put(`avatars/${fixtures.subjectId}`, new Uint8Array([1, 2, 3]));
		await app.models.subjects.setAvatar(fixtures.subjectId, { uploadedAt: Date.now() });

		let { files } = await download();

		expect([...files.keys()]).toEqual(["account.json", "picture.webp"]);
		expect([...files.get("picture.webp")!]).toEqual([1, 2, 3]);
	});

	test("leaves every secret and everybody else out", async () => {
		await app.models.subjects.create({
			email_address: "other@example.com",
			display_name: "Someone Else",
			username: "other",
			avatar: "",
		});
		await enrolAuthenticator(app, fixtures.subjectId);
		await passSecondStep(app, fixtures.subjectId);
		let credential = await app.models.credentials.findBySubjectId(fixtures.subjectId);
		let authenticator = await app.models.authenticators.findBySubject(fixtures.subjectId);
		let sessions = await app.models.sessions.findBySubjectId(fixtures.subjectId);

		let { raw, files } = await download();

		expect(read(files).signIn.twoStep).toMatchObject({ recoveryCodesLeft: 0 });
		let secrets = [
			PASSWORD,
			credential!.password_hash,
			authenticator!.sealed_secret,
			fixtures.clientSecret,
			...sessions.flatMap((session) => session.refresh_token_hash ?? []),
		];
		for (let secret of [...secrets, "other@example.com"]) expect(raw).not.toContain(secret);
	});

	test("leaves out an administrator's visits, which are not the person's own sign-ins", async () => {
		await app.models.sessions.create({
			subject_id: fixtures.subjectId,
			client_id: fixtures.clientId,
			ip_address: "203.0.113.99",
			support_request_id: "support-1",
		});

		expect((await download()).raw).not.toContain("203.0.113.99");
	});

	test("takes a recent sign-in, and the second step when it is on", async () => {
		await enrolAuthenticator(app, fixtures.subjectId);
		expect((await postForm(app, PAGE, {})).status).toBe(303);

		await passSecondStep(app, fixtures.subjectId);
		expect((await postForm(app, PAGE, {})).status).toBe(200);

		vi.setSystemTime(Date.now() + 50 * MINUTE);
		expect((await open()).status).toBe(303);
		expect((await postForm(app, PAGE, {})).status).toBe(303);
	});

	test("is for someone signed in", async () => {
		app.resetCookies();
		expect((await open()).status).toBe(303);
	});
});
