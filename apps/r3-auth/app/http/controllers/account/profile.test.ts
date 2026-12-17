/**
 * Router-level tests of the profile view and its edit form: what the page shows, that
 * the guard covers both, and every outcome the update can have — saved, rejected by the
 * validator with the typing preserved, and refused because the username is taken.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Base64Url } from "@sdxc/crypto";
import { unwrap } from "@sdxc/result";
import { beforeEach, describe, expect, test } from "vitest";

import type { TestApp } from "~/app/test/http";
import type { Fixtures } from "~/app/test/seed";

import { accountNumber } from "~/app/services/account-number";
import { createTestApp } from "~/app/test/http";
import { islandProps } from "~/app/test/islands";
import { EMAIL, ORIGIN, seed, signIn } from "~/app/test/seed";
import routes from "~/routes/web";

let app: TestApp;
let fixtures: Fixtures;

beforeEach(async () => {
	app = await createTestApp();
	fixtures = await seed(app);
});

/** Posts the edit form with the given fields, returning the redirect itself. */
async function submitEdit(fields: Record<string, string>): Promise<Response> {
	return await app.fetch(
		new Request(`${ORIGIN}${routes.account.profileEdit.action.href()}`, {
			method: "POST",
			headers: { "content-type": "application/x-www-form-urlencoded" },
			redirect: "manual",
			body: new URLSearchParams(fields),
		}),
	);
}

describe("GET /account/profile", () => {
	test("redirects a request with no session to /authorize", async () => {
		let response = await app.fetch(
			new Request(`${ORIGIN}${routes.account.profile.href()}`, { redirect: "manual" }),
		);

		expect(response.status).toBe(303);
		expect(response.headers.get("location")).toBe(routes.authorize.href());
	});

	test("shows the signed-in subject's name, username and email", async () => {
		await signIn(app, fixtures);

		let response = await app.fetch(new Request(`${ORIGIN}${routes.account.profile.href()}`));
		let html = await response.text();

		expect(response.status).toBe(200);
		expect(html).toContain("Jane Doe");
		expect(html).toContain("@jane");
		expect(html).toContain(accountNumber(fixtures.subjectId));
		expect(html).toContain("Copy account number");
		expect(html).not.toContain(fixtures.subjectId);
		expect(html).toContain(EMAIL);
		expect(html).toContain(routes.account.profileEdit.index.href());
	});

	/** JSON data blocks never execute, so the policy applies to every other inline script. */
	test("tells the browser the name to show beside their passkeys, after a change too", async () => {
		await signIn(app, fixtures);
		await submitEdit({ displayName: "Jane Roe", username: "jane" });

		let response = await app.fetch(new Request(`${ORIGIN}${routes.account.profile.href()}`));

		expect(islandProps(await response.text(), "PasskeySignal")["message"]).toEqual({
			kind: "details",
			rpId: new URL(ORIGIN).hostname,
			userId: Base64Url.encode(fixtures.subjectId),
			name: EMAIL,
			displayName: "Jane Roe",
		});
	});

	test("admits every inline script by the nonce its CSP names", async () => {
		await signIn(app, fixtures);

		let response = await app.fetch(new Request(`${ORIGIN}${routes.account.profile.href()}`));
		let html = await response.text();
		let policy = response.headers.get("content-security-policy") ?? "";
		let nonce = /'nonce-([^']+)'/.exec(policy)?.[1];
		let inline = [...html.matchAll(/<script(?![^>]*\ssrc=)([^>]*)>/g)]
			.map((match) => match[1])
			.filter((attributes) => !attributes?.includes('type="application/json"'));

		expect(nonce).toBeDefined();
		expect(inline.length).toBeGreaterThan(0);
		for (let attributes of inline) expect(attributes).toContain(`nonce="${nonce}"`);
	});

	test("marks its own navigation link as the current page", async () => {
		await signIn(app, fixtures);

		let response = await app.fetch(new Request(`${ORIGIN}${routes.account.profile.href()}`));
		let html = await response.text();

		expect(html).toContain(`href="${routes.account.profile.href()}" aria-current="page"`);
	});

	test("offers the admin link only to an admin", async () => {
		await signIn(app, fixtures);

		let asUser = await (
			await app.fetch(new Request(`${ORIGIN}${routes.account.profile.href()}`))
		).text();
		expect(asUser).not.toContain(routes.admin.dashboard.href());

		let { subjects } = await import("~/database/schema");
		await app.db.updateMany(subjects, { role: "admin" }, { where: { id: fixtures.subjectId } });

		let asAdmin = await (
			await app.fetch(new Request(`${ORIGIN}${routes.account.profile.href()}`))
		).text();
		expect(asAdmin).toContain(routes.admin.dashboard.href());
	});
});

describe("GET /account/profile/edit", () => {
	test("redirects a request with no session to /authorize", async () => {
		let response = await app.fetch(
			new Request(`${ORIGIN}${routes.account.profileEdit.index.href()}`, { redirect: "manual" }),
		);

		expect(response.status).toBe(303);
	});

	test("pre-fills the form from the stored row", async () => {
		await signIn(app, fixtures);

		let response = await app.fetch(
			new Request(`${ORIGIN}${routes.account.profileEdit.index.href()}`),
		);
		let html = await response.text();

		expect(response.status).toBe(200);
		expect(html).toContain('value="Jane Doe"');
		expect(html).toContain('value="jane"');
		expect(html).toContain('src="https://example.com/jane.png"');
	});
});

describe("POST /account/profile/edit", () => {
	test("saves both names and redirects to the profile", async () => {
		await signIn(app, fixtures);

		let response = await submitEdit({
			displayName: "Jane R. Doe",
			username: "janedoe",
		});

		expect(response.status).toBe(303);
		expect(response.headers.get("location")).toBe(routes.account.profile.href());

		let subject = await app.models.subjects.find(fixtures.subjectId);
		expect(subject?.display_name).toBe("Jane R. Doe");
		expect(subject?.username).toBe("janedoe");
	});

	test("never changes the email address, even when the form carries one", async () => {
		await signIn(app, fixtures);

		await submitEdit({
			displayName: "Jane Doe",
			username: "jane",
			email: "attacker@example.com",
			role: "admin",
		});

		let subject = await app.models.subjects.find(fixtures.subjectId);
		expect(subject?.email_address).toBe(EMAIL);
		expect(subject?.role).toBe("user");
	});

	test("re-renders when the display name is empty", async () => {
		await signIn(app, fixtures);

		let response = await submitEdit({
			displayName: "",
			username: "jane",
		});

		expect(response.status).toBe(400);

		let subject = await app.models.subjects.find(fixtures.subjectId);
		expect(subject?.display_name).toBe("Jane Doe");
	});

	test("says how to fix each refused field in the app's own words", async () => {
		await signIn(app, fixtures);

		let response = await submitEdit({ displayName: "", username: "" });
		let html = await response.text();

		expect(response.status).toBe(400);
		expect(html).toContain("Enter your display name.");
		expect(html).toContain(">Use only letters, numbers and dashes");
		expect(html).not.toContain("Expected");
	});

	test("says the same when a field is missing from the post, and only about that field", async () => {
		await signIn(app, fixtures);

		let response = await submitEdit({
			username: "jane",
		});
		let html = await response.text();

		expect(response.status).toBe(400);
		expect(html).toContain("Enter your display name.");
		expect(html).not.toContain(">Use only letters, numbers and dashes");
		expect(html).not.toContain("Expected");
	});

	test("saves a username in lowercase, and refuses one an address could not carry", async () => {
		await signIn(app, fixtures);
		let username = async () => (await app.models.subjects.find(fixtures.subjectId))?.username;

		for (let refused of ["jane/doe", "jane doe", "jane_doe", "..", "-jane"]) {
			let response = await submitEdit({ displayName: "Jane Doe", username: refused });
			expect(response.status).toBe(400);
			expect(await response.text()).toContain(">Use only letters, numbers and dashes");
		}
		expect(await username()).toBe("jane");

		expect((await submitEdit({ displayName: "Jane", username: " JaneDoe " })).status).toBe(303);
		expect(await username()).toBe("janedoe");
	});

	test("keeps a username from before the rule until it changes", async () => {
		unwrap(await app.models.subjects.update(fixtures.subjectId, { username: "Jane.Doe" }));
		await signIn(app, fixtures);

		expect((await submitEdit({ displayName: "J", username: "Jane.Doe" })).status).toBe(303);

		let subject = await app.models.subjects.find(fixtures.subjectId);
		expect(subject?.display_name).toBe("J");
		expect(subject?.username).toBe("Jane.Doe");
	});

	test("refuses a username somebody else holds in other capitals", async () => {
		unwrap(
			await app.models.subjects.create({
				email_address: "ada@example.com",
				display_name: "Ada",
				username: "AdaLovelace",
				avatar: "",
			}),
		);
		await signIn(app, fixtures);

		let response = await submitEdit({ displayName: "Jane Doe", username: "adalovelace" });

		expect(response.status).toBe(400);
		expect(await response.text()).toContain("already taken");
	});

	test("reports a username somebody else already holds instead of failing", async () => {
		unwrap(
			await app.models.subjects.create({
				email_address: "other@example.com",
				display_name: "Other Person",
				username: "taken",
				avatar: "https://example.com/other.png",
			}),
		);

		await signIn(app, fixtures);

		let response = await submitEdit({
			displayName: "Jane Doe",
			username: "taken",
		});
		let html = await response.text();

		expect(response.status).toBe(400);
		expect(html).toContain("already taken");

		let subject = await app.models.subjects.find(fixtures.subjectId);
		expect(subject?.username).toBe("jane");
	});

	test("redirects an unauthenticated post without touching anything", async () => {
		let response = await submitEdit({
			displayName: "Nobody",
			username: "nobody",
			avatar: "https://example.com/nobody.png",
		});

		expect(response.status).toBe(303);
		expect(response.headers.get("location")).toBe(routes.authorize.href());

		let subject = await app.models.subjects.find(fixtures.subjectId);
		expect(subject?.display_name).toBe("Jane Doe");
	});
});

describe("the language and time zone", () => {
	let names = { displayName: "Jane Doe", username: "jane" };

	beforeEach(async () => {
		await signIn(app, fixtures);
	});

	test("are saved, and shown on the profile", async () => {
		let response = await submitEdit({ ...names, locale: "es-AR", timezone: "Asia/Kolkata" });
		expect(response.status).toBe(303);

		let html = await (
			await app.fetch(new Request(`${ORIGIN}${routes.account.profile.href()}`))
		).text();
		expect(html).toContain("Español (Argentina)");
		expect(html).toContain("Asia/Kolkata");
	});

	test("are kept by a form without them", async () => {
		await submitEdit({ ...names, locale: "es", timezone: "UTC" });
		await submitEdit(names);

		let kept = await app.models.subjects.find(fixtures.subjectId);
		expect(kept).toMatchObject({ locale: "es", timezone: "UTC" });
	});

	test("are suggested from the browser, and stored only by saving", async () => {
		let response = await app.fetch(
			new Request(`${ORIGIN}${routes.account.profileEdit.index.href()}`, {
				headers: { "Accept-Language": "pt-BR" },
			}),
		);

		expect(await response.text()).toMatch(/<option value="pt-BR"[^>]* selected/);
		let subject = await app.models.subjects.find(fixtures.subjectId);
		expect(subject?.locale).toBeNull();
	});

	test("are refused when they are not on the lists", async () => {
		let response = await submitEdit({ ...names, locale: "es-JP", timezone: "Mars/Olympus" });
		let html = await response.text();

		expect(response.status).toBe(400);
		expect(html).toContain("Choose a language from the list.");
		expect(html).toContain("Choose a time zone from the list.");
		expect((await submitEdit({ ...names, locale: "" })).status).toBe(400);
	});
});
