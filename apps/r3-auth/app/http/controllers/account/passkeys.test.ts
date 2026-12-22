/**
 * Router-level tests of the passkeys page: enrolling through a software authenticator,
 * the challenge being spent and expiring, refusing a duplicate, the notice mail, and
 * renaming and removing only the signed-in subject's own passkeys.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Base64Url } from "@sdxc/crypto";
import { Authenticator } from "@sdxc/passkey/testing";
import { unwrap } from "@sdxc/result";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";

import type { TestApp } from "~/app/test/http";
import type { Fixtures } from "~/app/test/seed";

import { createTestApp } from "~/app/test/http";
import { islandProps } from "~/app/test/islands";
import { enrolThroughPage, issuedOptions, postForm } from "~/app/test/passkeys";
import { ORIGIN, seed, signIn } from "~/app/test/seed";
import en from "~/resources/locales/en";
import routes from "~/routes/web";

let app: TestApp;
let fixtures: Fixtures;

beforeEach(async () => {
	app = await createTestApp();
	fixtures = await seed(app);
});

afterEach(() => {
	vi.useRealTimers();
});

/** Fetches the passkeys page as the current browser. */
async function openPage(): Promise<Response> {
	return await app.fetch(
		new Request(`${ORIGIN}${routes.account.passkeys.index.href()}`, { redirect: "manual" }),
	);
}

describe("GET /account/passkeys", () => {
	test("sends a browser with no session to sign in", async () => {
		let response = await openPage();

		expect(response.status).toBe(303);
		expect(response.headers.get("location")).toBe(routes.authorize.href());
	});

	test("offers to add a passkey, excluding the ones already enrolled", async () => {
		await signIn(app, fixtures);
		let authenticator = await Authenticator.create();
		await enrolThroughPage(app, authenticator);

		let options = issuedOptions<PublicKeyCredentialCreationOptionsJSON>(
			await (await openPage()).text(),
			"PasskeyEnrol",
		);

		expect(options.excludeCredentials?.map((entry) => entry.id)).toEqual([authenticator.id]);
		expect(options.authenticatorSelection?.residentKey).toBe("required");
		expect(options.authenticatorSelection?.userVerification).toBe("required");
	});
});

describe("telling the browser which passkeys still work", () => {
	/** The message the page hands the browser. */
	async function signal(): Promise<unknown> {
		return islandProps(await (await openPage()).text(), "PasskeySignal")["message"];
	}

	/** The message listing these passkeys for the signed-in subject. */
	function accepted(credentialIds: string[]) {
		return {
			kind: "accepted",
			rpId: new URL(ORIGIN).hostname,
			userId: Base64Url.encode(fixtures.subjectId),
			credentialIds,
		};
	}

	test("lists every one on the account, and one fewer once it is removed", async () => {
		await signIn(app, fixtures);
		let phone = await Authenticator.create();
		let laptop = await Authenticator.create();
		await enrolThroughPage(app, phone);
		await enrolThroughPage(app, laptop);

		expect(await signal()).toEqual(accepted([phone.id, laptop.id]));

		let [first] = await app.models.passkeys.listBySubject(fixtures.subjectId);
		await postForm(app, routes.account.passkeys.action.href(), {
			intent: "remove",
			passkeyId: first?.id ?? "",
		});

		expect(await signal()).toEqual(accepted([laptop.id]));
	});

	test("sends an empty list when none is left, so the last one removed is hidden too", async () => {
		await signIn(app, fixtures);

		expect(await signal()).toEqual(accepted([]));
	});

	test("leaves out a suspended one, which never signs in again", async () => {
		await signIn(app, fixtures);
		await enrolThroughPage(app, await Authenticator.create());
		let [passkey] = await app.models.passkeys.listBySubject(fixtures.subjectId);
		await app.models.passkeys.suspend(passkey?.id ?? "", Date.now());

		expect(await signal()).toEqual(accepted([]));
	});
});

describe("enrolling a passkey", () => {
	test("stores it under the browser it came from and mails a notice", async () => {
		await signIn(app, fixtures);
		let authenticator = await Authenticator.create();

		let response = await enrolThroughPage(app, authenticator);

		expect(response.status).toBe(303);
		let [passkey] = await app.models.passkeys.listBySubject(fixtures.subjectId);
		expect(passkey?.credential_id).toBe(authenticator.id);
		expect(passkey?.name).toMatch(/Safari on iOS$/);
		expect(app.mail.messages.at(-1)?.subject).toBe(en.emails.passkeyAdded.subject);

		let html = await (await openPage()).text();
		expect(html).toContain(passkey?.name ?? "");
	});

	test("spends the challenge, so the same response cannot enrol twice", async () => {
		await signIn(app, fixtures);
		let authenticator = await Authenticator.create();
		let page = await (await openPage()).text();
		let credential = JSON.stringify(
			await authenticator.register(
				issuedOptions<PublicKeyCredentialCreationOptionsJSON>(page, "PasskeyEnrol"),
			),
		);
		let action = routes.account.passkeys.action.href();

		expect((await postForm(app, action, { intent: "enrol", credential })).status).toBe(303);
		await openPage();
		let replay = await postForm(app, action, { intent: "enrol", credential });

		expect(replay.status).toBe(400);
		expect(await replay.text()).toContain(en.passkeys.errors.rejected);
		expect(await app.models.passkeys.listBySubject(fixtures.subjectId)).toHaveLength(1);
	});

	test("refuses a response to a challenge older than five minutes", async () => {
		await signIn(app, fixtures);
		let authenticator = await Authenticator.create();
		let page = await (await openPage()).text();
		let credential = JSON.stringify(
			await authenticator.register(
				issuedOptions<PublicKeyCredentialCreationOptionsJSON>(page, "PasskeyEnrol"),
			),
		);

		vi.useFakeTimers({ toFake: ["Date"], now: Date.now() + 5 * 60 * 1000 });
		let response = await postForm(app, routes.account.passkeys.action.href(), {
			intent: "enrol",
			credential,
		});

		expect(response.status).toBe(400);
		expect(await response.text()).toContain(en.passkeys.errors.challenge);
	});

	test("loads a refusal as a new page, so its reason shows", async () => {
		await signIn(app, fixtures);
		let action = routes.account.passkeys.action.href();

		let refused = await postForm(app, action, { intent: "enrol", credential: "{}" });
		let html = await refused.text();

		expect(islandProps(html, "PasskeyNotice")["error"]).toBe(en.passkeys.errors.challenge);
		let form = /<form[^>]*>(?=<input type="hidden" name="intent" value="enrol")/.exec(html);
		expect(form?.[0]).toContain("data-rmx-document");
	});

	test("refuses the same authenticator twice", async () => {
		await signIn(app, fixtures);
		let authenticator = await Authenticator.create();
		await enrolThroughPage(app, authenticator);

		let response = await enrolThroughPage(app, authenticator);

		expect(response.status).toBe(400);
		expect(await response.text()).toContain(en.passkeys.errors.duplicate);
	});
});

describe("renaming and removing", () => {
	test("renames and removes the subject's own passkey", async () => {
		await signIn(app, fixtures);
		await enrolThroughPage(app, await Authenticator.create());
		let [passkey] = await app.models.passkeys.listBySubject(fixtures.subjectId);
		let action = routes.account.passkeys.action.href();

		await postForm(app, action, {
			intent: "rename",
			passkeyId: passkey?.id ?? "",
			name: " Work laptop ",
		});
		expect((await app.models.passkeys.find(passkey?.id ?? ""))?.name).toBe("Work laptop");

		await postForm(app, action, { intent: "remove", passkeyId: passkey?.id ?? "" });
		expect(await app.models.passkeys.listBySubject(fixtures.subjectId)).toHaveLength(0);
	});

	test("leaves another subject's passkey alone", async () => {
		let other = unwrap(
			await app.models.subjects.create({
				email_address: "other@example.com",
				display_name: "Other",
				username: "other",
				avatar: "",
				email_verified_at: Date.now(),
			}),
		);
		let theirs = unwrap(
			await app.models.passkeys.enrol(
				other.id,
				{
					id: "their-credential",
					publicKey: "key",
					algorithm: -7,
					counter: 0,
					transports: [],
					aaguid: "00000000-0000-0000-0000-000000000000",
					attestation: "none",
					userVerified: true,
					syncable: true,
					backedUp: true,
				},
				"Their phone",
			),
		);
		await signIn(app, fixtures);
		let action = routes.account.passkeys.action.href();

		await postForm(app, action, { intent: "rename", passkeyId: theirs.id, name: "Mine now" });
		await postForm(app, action, { intent: "remove", passkeyId: theirs.id });

		expect((await app.models.passkeys.find(theirs.id))?.name).toBe("Their phone");
	});

	test("refuses an empty name", async () => {
		await signIn(app, fixtures);
		await enrolThroughPage(app, await Authenticator.create());
		let [passkey] = await app.models.passkeys.listBySubject(fixtures.subjectId);

		let response = await postForm(app, routes.account.passkeys.action.href(), {
			intent: "rename",
			passkeyId: passkey?.id ?? "",
			name: "   ",
		});

		expect(response.status).toBe(400);
		let html = await response.text();
		expect(html).toMatch(/data-field-error[^>]*>Enter a name of up to 64 characters\./);
		expect(html).toMatch(new RegExp(`<dialog(?=[^>]*\\sopen)[^>]*id="rename-${passkey?.id}"`));
	});
});
