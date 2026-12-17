/**
 * Router-level tests for the admin dashboard and for the boundary around the whole
 * area: the counts it renders, and the guard that sends a signed-in non-admin to their
 * own account. The guard reads the role from the database on every request, so a
 * demotion takes effect on the next one.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { unwrap } from "@sdxc/result";
import { beforeEach, describe, expect, test } from "vitest";

import type { TestApp } from "~/app/test/http";
import type { Fixtures } from "~/app/test/seed";

import { dayOf } from "~/app/models/sign-in-days";
import { createTestApp } from "~/app/test/http";
import { postForm } from "~/app/test/passkeys";
import { authorizeUrl, EMAIL, ORIGIN, seed, signIn } from "~/app/test/seed";
import { passSecondStep } from "~/app/test/two-step";
import en from "~/resources/locales/en";
import routes from "~/routes/web";

let app: TestApp;
let fixtures: Fixtures;

/** Promotes the seeded subject and signs the client in as them. */
async function signInAsAdmin(): Promise<void> {
	unwrap(await app.models.subjects.update(fixtures.subjectId, { role: "admin" }));
	await signIn(app, fixtures);
	await passSecondStep(app, fixtures.subjectId);
}

/** Fetches an admin URL, returning a guard's redirect as the response. */
async function get(path: string): Promise<Response> {
	return await app.fetch(new Request(`${ORIGIN}${path}`, { redirect: "manual" }));
}

beforeEach(async () => {
	app = await createTestApp();
	fixtures = await seed(app);
});

describe("GET /admin", () => {
	test("renders the client, subject and active-session counts", async () => {
		await signInAsAdmin();

		let response = await get(routes.admin.dashboard.href());
		let html = await response.text();

		expect(response.status).toBe(200);
		expect(html).toContain("Apps people can sign in to");
		expect(html).toContain("People with an account");
		expect(html).toContain("Active sessions");
		expect(html).toContain(">1<");
	});

	/**
	 * The layout carries the page title as the one `<h1>`, so every card and dialog title on
	 * the page sits a level below it in the document outline.
	 */
	test("names the page with a single level-one heading", async () => {
		await signInAsAdmin();

		let html = await (await get(routes.admin.dashboard.href())).text();

		expect(html.match(/<h1\b/g)).toHaveLength(1);
	});

	test("counts every registered client", async () => {
		unwrap(
			await app.models.clients.create({
				name: "Second App",
				redirect_uri: "https://second.example.com/callback",
				logout_uri: "https://second.example.com/logout",
			}),
		);
		await signInAsAdmin();

		let html = await (await get(routes.admin.dashboard.href())).text();

		expect(html).toContain(">2<");
	});

	test("lists what needs attention, and says so when nothing does", async () => {
		await signInAsAdmin();
		let quiet = await (await get(routes.admin.dashboard.href())).text();
		expect(quiet).toContain(en.admin.dashboard.attention.empty);

		await app.models.twoStepResets.request(fixtures.subjectId, Date.now());
		let html = await (await get(routes.admin.dashboard.href())).text();

		expect(html).not.toContain(en.admin.dashboard.attention.empty);
		expect(html).toContain("Jane Doe asked to reset two-step sign-in");
	});

	test("counts a sign-in by how it was proved, and a wrong password as refused", async () => {
		let today = async () => await app.models.signInDays.since(dayOf(Date.now()));
		await app.fetch(new Request(authorizeUrl(fixtures), { redirect: "manual" }));
		await postForm(app, routes.passwordSignIn.action.href(), { email: EMAIL, password: "wrong" });
		expect(await today()).toMatchObject([{ method: "pwd", accepted: 0, refused: 1 }]);

		await signInAsAdmin();

		expect(await today()).toMatchObject([{ method: "pwd", accepted: 1, refused: 1 }]);
		let html = await (await get(routes.admin.dashboard.href())).text();
		expect(html).toContain(en.admin.dashboard.methods.names.pwd);
		expect(html).toContain("not counted yet");
	});

	test("leads back to the admin's own account", async () => {
		await signInAsAdmin();

		let html = await (await get(routes.admin.dashboard.href())).text();

		expect(html).toContain(`href="${routes.account.profile.href()}"`);
	});

	test("carries the admin navigation and the current-section marker", async () => {
		await signInAsAdmin();

		let html = await (await get(routes.admin.dashboard.href())).text();

		expect(html).toContain("Admin navigation");
		expect(html).toContain('aria-current="page"');
		expect(html).toContain(routes.admin.clients.index.href());
		expect(html).toContain(routes.admin.subjects.href());
	});
});

describe("the admin area's authorization", () => {
	test("redirects a signed-in non-admin subject to /account/sessions", async () => {
		await signIn(app, fixtures);
		await passSecondStep(app, fixtures.subjectId);

		let response = await get(routes.admin.dashboard.href());

		expect(response.status).toBe(303);
		expect(response.headers.get("location")).toBe(routes.account.sessions.index.href());
	});

	test("refuses a non-admin on every admin URL, not only the dashboard", async () => {
		await signIn(app, fixtures);
		await passSecondStep(app, fixtures.subjectId);

		for (let path of [
			routes.admin.clients.index.href(),
			routes.admin.clientNew.index.href(),
			routes.admin.client.index.href({ clientId: fixtures.clientId }),
			routes.admin.clientEdit.index.href({ clientId: fixtures.clientId }),
			routes.admin.subjects.href(),
			routes.admin.subject.index.href({ subjectId: fixtures.subjectId }),
			routes.admin.subjectEdit.index.href({ subjectId: fixtures.subjectId }),
		]) {
			let response = await get(path);
			expect(response.status).toBe(303);
			expect(response.headers.get("location")).toBe(routes.account.sessions.index.href());
		}
	});

	test("sends an unauthenticated visitor to /authorize instead", async () => {
		let response = await get(routes.admin.dashboard.href());

		expect(response.status).toBe(303);
		expect(response.headers.get("location")).toBe(routes.authorize.href());
	});

	test("a subject demoted after signing in loses access on the next request", async () => {
		await signInAsAdmin();
		expect((await get(routes.admin.dashboard.href())).status).toBe(200);

		unwrap(await app.models.subjects.update(fixtures.subjectId, { role: "user" }));

		expect((await get(routes.admin.dashboard.href())).status).toBe(303);
	});
});
