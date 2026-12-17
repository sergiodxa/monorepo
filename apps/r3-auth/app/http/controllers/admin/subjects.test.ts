/**
 * Router-level tests for the three subject-administration pages: the paginated listing,
 * the detail page with its sessions and provider links, its three intents, and the
 * editor. The session-revocation tests also pin that a session id — which is a refresh
 * token — is accepted from the form without appearing in the rendered page.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { unwrap } from "@sdxc/result";
import { beforeEach, describe, expect, test } from "vitest";

import type { TestApp } from "~/app/test/http";
import type { Fixtures } from "~/app/test/seed";

import { accountNumber } from "~/app/services/account-number";
import { createTestApp } from "~/app/test/http";
import { ORIGIN, seed, signIn } from "~/app/test/seed";
import { passSecondStep } from "~/app/test/two-step";
import { AUTH_SERVER_CLIENT_ID } from "~/config/oidc";
import routes from "~/routes/web";

/** A Chrome-on-macOS agent, so the device label has something recognizable to derive. */
const DESKTOP_AGENT =
	"Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Safari/537.36";

let app: TestApp;
let fixtures: Fixtures;

/** Promotes the seeded subject and signs the client in as them. */
async function signInAsAdmin(): Promise<void> {
	unwrap(await app.models.subjects.update(fixtures.subjectId, { role: "admin" }));
	await signIn(app, fixtures);
	await passSecondStep(app, fixtures.subjectId);
}

/** Fetches an admin URL without following redirects. */
async function get(path: string): Promise<Response> {
	return await app.fetch(new Request(`${ORIGIN}${path}`, { redirect: "manual" }));
}

/** Posts a form to an admin URL without following redirects. */
async function post(path: string, body: Record<string, string>): Promise<Response> {
	return await app.fetch(
		new Request(`${ORIGIN}${path}`, {
			method: "POST",
			headers: { "content-type": "application/x-www-form-urlencoded" },
			redirect: "manual",
			body: new URLSearchParams(body),
		}),
	);
}

/** Registers a second subject, so the listing and the deletions have a target. */
async function createOtherSubject(suffix = "1"): Promise<string> {
	let subject = unwrap(
		await app.models.subjects.create({
			email_address: `other-${suffix}@example.com`,
			display_name: `Other Person ${suffix}`,
			username: `other${suffix}`,
			avatar: "https://example.com/other.png",
		}),
	);
	return subject.id;
}

beforeEach(async () => {
	app = await createTestApp();
	fixtures = await seed(app);
	await signInAsAdmin();
});

describe("GET /admin/subjects", () => {
	test("lists the registered subjects with their address and role", async () => {
		let response = await get(routes.admin.subjects.href());
		let html = await response.text();

		expect(response.status).toBe(200);
		expect(html).toContain("Jane Doe");
		expect(html).toContain("jane@example.com");
		expect(html).toContain("Admin");
		expect(html).toContain(routes.admin.subject.index.href({ subjectId: fixtures.subjectId }));
	});

	test("paginates at ten rows", async () => {
		for (let index = 0; index < 10; index++) await createOtherSubject(String(index));

		let first = await (await get(routes.admin.subjects.href())).text();
		expect(first).toContain('data-slot="pagination"');
		expect(first).toContain("?page=2");

		/**
		 * Oldest first, so the seeded subject leads page one and the last filler is
		 * alone on page two.
		 */
		expect(first).toContain("@jane<");

		let second = await (await get(`${routes.admin.subjects.href()}?page=2`)).text();
		expect(second).toContain("Other Person 9");
		expect(second).not.toContain("@jane<");
	});

	test("links the pages around the current one and leaves the rest out", async () => {
		for (let index = 0; index < 60; index++) await createOtherSubject(String(index));

		let html = await (await get(`${routes.admin.subjects.href()}?page=4&sort=name`)).text();
		let pages = [...html.matchAll(/href="[^"]*[?]page=(\d+)&amp;sort=name"[^>]*>(\d+)</g)];

		expect(pages.map((match) => match[2])).toEqual(["1", "3", "4", "5", "7"]);
		expect(pages.every((match) => match[1] === match[2])).toBe(true);
		expect(html).toContain("Page 4 of 7");
	});

	test.each(["person 1", "OTHER-1@", "@other-1", "  Person 1 "])(
		"finds people by name, username or email: %s",
		async (search) => {
			for (let index = 0; index < 3; index++) await createOtherSubject(String(index));

			let query = new URLSearchParams({ q: search });
			let html = await (await get(`${routes.admin.subjects.href()}?${query}`)).text();

			expect(html).toContain("Other Person 1");
			expect(html).not.toContain("Other Person 2");
			expect(html).toContain("1 user found");
		},
	);

	test("finds one person by their id", async () => {
		await createOtherSubject("1");

		let query = new URLSearchParams({ q: fixtures.subjectId });
		let html = await (await get(`${routes.admin.subjects.href()}?${query}`)).text();

		expect(html).toContain("1 user found");
		expect(html).not.toContain("Other Person 1");
	});

	test("finds one person by the account number they read out", async () => {
		await createOtherSubject("1");
		let number = accountNumber(fixtures.subjectId);

		for (let typed of [number, number.replaceAll("-", ""), number.replaceAll("-", " ")]) {
			let query = new URLSearchParams({ q: typed });
			let html = await (await get(`${routes.admin.subjects.href()}?${query}`)).text();

			expect(html).toContain("1 user found");
			expect(html).toContain("@jane<");
		}

		let page = await (
			await get(routes.admin.subject.index.href({ subjectId: fixtures.subjectId }))
		).text();
		expect(page).toContain(number);
	});

	test("keeps the search while paging, and starts a new one on its first page", async () => {
		for (let index = 0; index < 12; index++) await createOtherSubject(String(index));

		let html = await (await get(`${routes.admin.subjects.href()}?q=other&page=2`)).text();

		expect(html).toContain("12 users found");
		expect(html).toMatch(/href="[^"]*[?]q=other&amp;page=1"/);
		expect(html).not.toMatch(/<input[^>]*type="hidden"[^>]*name="page"/);
	});

	test("says when nobody matches and links back to everyone", async () => {
		let html = await (await get(`${routes.admin.subjects.href()}?q=%3Cb%3Ezzz`)).text();

		expect(html).toContain("Nobody matches");
		expect(html).not.toContain("<b>zzz");
		expect(html).toContain("Show everyone");
	});

	test("renders an empty state when the page holds nothing", async () => {
		let html = await (await get(`${routes.admin.subjects.href()}?page=99`)).text();

		expect(html).toContain("No users here");
	});
});

describe("GET /admin/subjects/:subjectId", () => {
	test("disconnects one account and tells its owner, leaving the others", async () => {
		let other = await createOtherSubject();
		let [work, personal] = await Promise.all(
			["1", "2"].map(async (external_id) =>
				unwrap(
					await app.models.connections.create({
						provider: "github",
						external_id,
						subject_id: other,
						account_name: `octocat-${external_id}`,
					}),
				),
			),
		);
		let page = routes.admin.subject.index.href({ subjectId: other });
		expect(await (await get(page)).text()).toContain("GitHub · octocat-1");

		let response = await post(routes.admin.subject.action.href({ subjectId: other }), {
			intent: "disconnect",
			connectionId: work!.id,
		});

		expect(response.status).toBe(303);
		let left = await app.models.connections.findBySubjectId(other);
		expect(left.map((row) => row.id)).toEqual([personal!.id]);
		let notice = app.mail.messages.at(-1);
		expect(notice?.subject).toBe("GitHub is no longer connected to your account");
		expect(notice?.text).toContain("We disconnected it for you");
	});

	test("leaves an account connected to somebody else alone", async () => {
		let [owner, other] = [await createOtherSubject("owner"), await createOtherSubject("other")];
		let theirs = unwrap(
			await app.models.connections.create({
				provider: "github",
				external_id: "7",
				subject_id: owner,
			}),
		);

		await post(routes.admin.subject.action.href({ subjectId: other }), {
			intent: "disconnect",
			connectionId: theirs.id,
		});

		expect(await app.models.connections.findBySubjectId(owner)).toHaveLength(1);
	});

	test("renders the profile, the sessions and the connected accounts", async () => {
		unwrap(
			await app.models.connections.create({
				provider: "github",
				external_id: "MDQ6VXNlcjE=",
				subject_id: fixtures.subjectId,
			}),
		);

		let response = await get(routes.admin.subject.index.href({ subjectId: fixtures.subjectId }));
		let html = await response.text();

		expect(response.status).toBe(200);
		expect(html).toContain("Jane Doe");
		expect(html).toContain("jane@example.com");
		expect(html).toContain("Active sessions");
		expect(html).toContain("Connected accounts");
		expect(html).toContain("GitHub");
		expect(html).toContain("MDQ6VXNlcjE=");
	});

	test("lists the apps the person authorized, each linked to its page, leaving this server out", async () => {
		let subjectId = await createOtherSubject();
		let path = routes.admin.subject.index.href({ subjectId });
		expect(await (await get(path)).text()).toContain("No authorized apps");

		unwrap(await app.models.grants.findOrCreate(subjectId, fixtures.clientId));
		unwrap(await app.models.clients.ensureAuthServerClient(new URL(ORIGIN)));
		unwrap(await app.models.grants.findOrCreate(subjectId, AUTH_SERVER_CLIENT_ID));
		let html = await (await get(path)).text();

		expect(html).toContain("Authorized apps");
		expect(html).toMatch(/Authorized \w{3} \d{1,2}, \d{4}/);
		expect(html).toContain(
			`href="${routes.admin.client.index.href({ clientId: fixtures.clientId })}"`,
		);
		expect(html).not.toContain(
			`href="${routes.admin.client.index.href({ clientId: AUTH_SERVER_CLIENT_ID })}"`,
		);
	});

	test("labels a session's device and names the client it belongs to", async () => {
		let other = await createOtherSubject();
		unwrap(
			await app.models.sessions.create({
				subject_id: other,
				client_id: fixtures.clientId,
				ip_address: "203.0.113.9",
				user_agent: DESKTOP_AGENT,
			}),
		);

		let html = await (await get(routes.admin.subject.index.href({ subjectId: other }))).text();

		expect(html).toContain("Chrome");
		expect(html).toContain("macOS");
		expect(html).toContain("203.0.113.9");
		expect(html).toContain("Client App");
	});

	test("shows an empty sessions state and no revoke-all for a subject with none", async () => {
		let other = await createOtherSubject();

		let html = await (await get(routes.admin.subject.index.href({ subjectId: other }))).text();

		expect(html).toContain("No active sessions");
		expect(html).not.toContain("Sign out everywhere");
		expect(html).toContain("No connected accounts");
	});

	test("offers revoke-all only once there is more than one session", async () => {
		let other = await createOtherSubject();
		unwrap(
			await app.models.sessions.create({
				subject_id: other,
				client_id: fixtures.clientId,
				ip_address: null,
				user_agent: DESKTOP_AGENT,
			}),
		);

		let one = await (await get(routes.admin.subject.index.href({ subjectId: other }))).text();
		expect(one).not.toContain("Sign out everywhere");

		unwrap(
			await app.models.sessions.create({
				subject_id: other,
				client_id: fixtures.clientId,
				ip_address: null,
				user_agent: DESKTOP_AGENT,
			}),
		);

		let two = await (await get(routes.admin.subject.index.href({ subjectId: other }))).text();
		expect(two).toContain("Sign out everywhere");
	});

	test("each confirmation is a native dialog holding a real form that posts the intent", async () => {
		let other = await createOtherSubject();
		unwrap(
			await app.models.sessions.create({
				subject_id: other,
				client_id: fixtures.clientId,
				ip_address: null,
				user_agent: DESKTOP_AGENT,
			}),
		);

		let html = await (await get(routes.admin.subject.index.href({ subjectId: other }))).text();

		expect(html).toContain('command="show-modal"');
		expect(html).toContain('role="alertdialog"');
		expect(html).toContain('closedby="closerequest"');
		expect(html).toContain('<form method="post"');

		/**
		 * A button inside a form defaults to type="submit", and the platform ignores an
		 * Invoker Command on a submit button — so the cancel control must carry an
		 * explicit type="button" for the close command to fire.
		 */
		let cancel = html.match(/<button[^>]*command="close"[^>]*>/);
		expect(cancel?.[0]).toContain('type="button"');
	});

	test("the revoke dialog is keyed by row position, never by the session id", async () => {
		let other = await createOtherSubject();
		let session = unwrap(
			await app.models.sessions.create({
				subject_id: other,
				client_id: fixtures.clientId,
				ip_address: null,
				user_agent: DESKTOP_AGENT,
			}),
		);

		let html = await (await get(routes.admin.subject.index.href({ subjectId: other }))).text();

		expect(html).toContain('id="revoke-session-0"');
		expect(html).not.toContain(`id="revoke-session-${session.id}"`);
		expect(html).toContain(`value="${session.id}"`);
	});

	test("a confirmation is keyed by its record, so it never turns into the next row's", async () => {
		let connection = unwrap(
			await app.models.connections.create({
				provider: "github",
				external_id: "MDQ6VXNlcjE=",
				subject_id: fixtures.subjectId,
			}),
		);

		let path = routes.admin.subject.index.href({ subjectId: fixtures.subjectId });
		let html = await (await get(path)).text();

		expect(html).toContain(`data-rmx-key="disconnect-0:disconnect:${connection.id}"`);
	});

	test("answers 404 for a subject that does not exist", async () => {
		let response = await get(
			routes.admin.subject.index.href({ subjectId: "00000000-0000-0000-0000-000000000000" }),
		);

		expect(response.status).toBe(404);
	});
});

describe("POST /admin/subjects/:subjectId", () => {
	test("intent=revoke-session revokes exactly that session", async () => {
		let other = await createOtherSubject();
		let kept = unwrap(
			await app.models.sessions.create({
				subject_id: other,
				client_id: fixtures.clientId,
				ip_address: null,
				user_agent: DESKTOP_AGENT,
			}),
		);
		let doomed = unwrap(
			await app.models.sessions.create({
				subject_id: other,
				client_id: fixtures.clientId,
				ip_address: null,
				user_agent: DESKTOP_AGENT,
			}),
		);

		let response = await post(routes.admin.subject.action.href({ subjectId: other }), {
			intent: "revoke-session",
			sessionId: doomed.id,
		});

		expect(response.status).toBe(303);
		expect(response.headers.get("location")).toBe(
			routes.admin.subject.index.href({ subjectId: other }),
		);
		expect(await app.models.sessions.find(doomed.id)).toBeNull();
		expect(await app.models.sessions.find(kept.id)).not.toBeNull();
	});

	/**
	 * The page a revoke is posted to names the subject being administered, so a session id
	 * belonging to anyone else — a stale form, or one edited by hand — leaves that row alone.
	 */
	test("intent=revoke-session leaves a session belonging to another subject alone", async () => {
		let other = await createOtherSubject();
		let bystander = await createOtherSubject("2");
		let foreign = unwrap(
			await app.models.sessions.create({
				subject_id: bystander,
				client_id: fixtures.clientId,
				ip_address: null,
				user_agent: DESKTOP_AGENT,
			}),
		);

		let response = await post(routes.admin.subject.action.href({ subjectId: other }), {
			intent: "revoke-session",
			sessionId: foreign.id,
		});

		expect(response.status).toBe(303);
		expect(response.headers.get("location")).toBe(
			routes.admin.subject.index.href({ subjectId: other }),
		);
		expect(await app.models.sessions.find(foreign.id)).not.toBeNull();
	});

	test("intent=revoke-all-sessions clears every session for that subject only", async () => {
		let other = await createOtherSubject();
		unwrap(
			await app.models.sessions.create({
				subject_id: other,
				client_id: fixtures.clientId,
				ip_address: null,
				user_agent: DESKTOP_AGENT,
			}),
		);
		unwrap(
			await app.models.sessions.create({
				subject_id: other,
				client_id: fixtures.clientId,
				ip_address: null,
				user_agent: DESKTOP_AGENT,
			}),
		);
		let adminSessionsBefore = await app.models.sessions.findBySubjectId(fixtures.subjectId);

		let response = await post(routes.admin.subject.action.href({ subjectId: other }), {
			intent: "revoke-all-sessions",
		});

		expect(response.status).toBe(303);
		expect(await app.models.sessions.findBySubjectId(other)).toHaveLength(0);
		expect(await app.models.sessions.findBySubjectId(fixtures.subjectId)).toHaveLength(
			adminSessionsBefore.length,
		);
	});

	test("intent=delete removes the subject with its sessions and grants", async () => {
		let other = await createOtherSubject();
		unwrap(
			await app.models.sessions.create({
				subject_id: other,
				client_id: fixtures.clientId,
				ip_address: null,
				user_agent: DESKTOP_AGENT,
			}),
		);
		unwrap(await app.models.grants.findOrCreate(other, fixtures.clientId));

		let response = await post(routes.admin.subject.action.href({ subjectId: other }), {
			intent: "delete",
		});

		expect(response.status).toBe(303);
		expect(response.headers.get("location")).toBe(routes.admin.subjects.href());
		expect(await app.models.subjects.find(other)).toBeNull();
		expect(await app.models.sessions.findBySubjectId(other)).toHaveLength(0);
		expect(await app.models.grants.findBySubjectId(other)).toHaveLength(0);
	});

	test("an unknown intent is refused and nothing is removed", async () => {
		let other = await createOtherSubject();
		unwrap(
			await app.models.sessions.create({
				subject_id: other,
				client_id: fixtures.clientId,
				ip_address: null,
				user_agent: DESKTOP_AGENT,
			}),
		);

		let response = await post(routes.admin.subject.action.href({ subjectId: other }), {
			intent: "impersonate",
		});

		expect(response.status).toBe(400);
		expect(await app.models.subjects.find(other)).not.toBeNull();
		expect(await app.models.sessions.findBySubjectId(other)).toHaveLength(1);
	});

	test("revoke-session without a session id is refused", async () => {
		let other = await createOtherSubject();
		unwrap(
			await app.models.sessions.create({
				subject_id: other,
				client_id: fixtures.clientId,
				ip_address: null,
				user_agent: DESKTOP_AGENT,
			}),
		);

		let response = await post(routes.admin.subject.action.href({ subjectId: other }), {
			intent: "revoke-session",
		});

		expect(response.status).toBe(400);
		expect(await app.models.sessions.findBySubjectId(other)).toHaveLength(1);
	});
});

describe("/admin/subjects/:subjectId/edit", () => {
	test("GET fills the form and shows the address as read-only", async () => {
		let response = await get(
			routes.admin.subjectEdit.index.href({ subjectId: fixtures.subjectId }),
		);
		let html = await response.text();

		expect(response.status).toBe(200);
		expect(html).toContain('value="Jane Doe"');
		expect(html).toContain('value="jane"');
		expect(html).toContain("readonly");
		expect(html).toContain('name="role"');
	});

	test("POST persists the edit and redirects to the detail page", async () => {
		let response = await post(
			routes.admin.subjectEdit.action.href({ subjectId: fixtures.subjectId }),
			{
				displayName: "Jane Q. Doe",
				username: "janeq",
				role: "user",
			},
		);

		expect(response.status).toBe(303);
		expect(response.headers.get("location")).toBe(
			routes.admin.subject.index.href({ subjectId: fixtures.subjectId }),
		);

		let subject = await app.models.subjects.find(fixtures.subjectId);
		expect(subject?.display_name).toBe("Jane Q. Doe");
		expect(subject?.username).toBe("janeq");
		expect(subject?.avatar).toBe("https://example.com/jane.png");
		expect(subject?.role).toBe("user");
		/** The edit form omits the address field, so it stays unchanged. */
		expect(subject?.email_address).toBe("jane@example.com");
	});

	test("the email-verified box round trips in both directions", async () => {
		let other = await createOtherSubject();

		await post(routes.admin.subjectEdit.action.href({ subjectId: other }), {
			displayName: "Other Person 1",
			username: "other1",
			role: "user",
			emailVerified: "on",
		});
		expect((await app.models.subjects.find(other))?.email_verified_at).not.toBeNull();

		await post(routes.admin.subjectEdit.action.href({ subjectId: other }), {
			displayName: "Other Person 1",
			username: "other1",
			role: "user",
		});
		expect((await app.models.subjects.find(other))?.email_verified_at).toBeNull();
	});

	test("POST can promote a subject to admin", async () => {
		let other = await createOtherSubject();

		await post(routes.admin.subjectEdit.action.href({ subjectId: other }), {
			displayName: "Other Person 1",
			username: "other1",
			role: "admin",
		});

		expect((await app.models.subjects.find(other))?.role).toBe("admin");
	});

	test("POST refuses a role the enum does not contain", async () => {
		let response = await post(
			routes.admin.subjectEdit.action.href({ subjectId: fixtures.subjectId }),
			{
				displayName: "Jane Doe",
				username: "jane",
				role: "superuser",
			},
		);

		expect(response.status).toBe(400);
		expect((await app.models.subjects.find(fixtures.subjectId))?.role).toBe("admin");
	});

	test("POST removes a picture only when asked, wherever it is kept", async () => {
		let path = routes.admin.subjectEdit.action.href({ subjectId: fixtures.subjectId });
		let names = { displayName: "Jane Doe", username: "jane", role: "admin" };

		await post(path, { ...names, removePicture: "on" });
		expect((await app.models.subjects.find(fixtures.subjectId))?.avatar).toBe("");
		expect(await (await get(path)).text()).not.toContain('name="removePicture"');

		await app.avatars.put(`avatars/${fixtures.subjectId}`, "picture");
		await app.models.subjects.setAvatar(fixtures.subjectId, { uploadedAt: 5 });
		expect(await (await get(path)).text()).toContain('name="removePicture"');

		await post(path, names);
		expect((await app.models.subjects.find(fixtures.subjectId))?.avatar_uploaded_at).toBe(5);

		await post(path, { ...names, removePicture: "on" });
		expect((await app.models.subjects.find(fixtures.subjectId))?.avatar_uploaded_at).toBeNull();
		expect((await app.avatars.list()).objects).toHaveLength(0);
	});

	test("deleting an account deletes its uploaded picture", async () => {
		let other = await createOtherSubject();
		await app.avatars.put(`avatars/${other}`, "picture");
		await app.models.subjects.setAvatar(other, { uploadedAt: 5 });

		await post(routes.admin.subject.action.href({ subjectId: other }), { intent: "delete" });

		expect(await app.models.subjects.find(other)).toBeNull();
		expect((await app.avatars.list()).objects).toHaveLength(0);
	});

	test("the edit form has real words in every field, so none shows a missing text's name", async () => {
		let response = await get(
			routes.admin.subjectEdit.index.href({ subjectId: fixtures.subjectId }),
		);

		expect(await response.text()).not.toContain("admin.subjects.");
	});

	test("POST reports a username somebody else already holds on its field", async () => {
		await createOtherSubject();

		let response = await post(
			routes.admin.subjectEdit.action.href({ subjectId: fixtures.subjectId }),
			{
				displayName: "Typed Name",
				username: "other1",
				role: "admin",
			},
		);
		let html = await response.text();

		expect(response.status).toBe(400);
		expect(html).toContain("That username is already taken.");
		expect(html).toMatch(/<input[^>]*aria-invalid="true"[^>]*name="username"/);
		expect(html).toContain('value="Typed Name"');
		expect(html).toContain('value="other1"');

		let subject = await app.models.subjects.find(fixtures.subjectId);
		expect(subject?.username).toBe("jane");
		expect(subject?.display_name).toBe("Jane Doe");
	});

	test("POST keeps what was typed when refused", async () => {
		let response = await post(
			routes.admin.subjectEdit.action.href({ subjectId: fixtures.subjectId }),
			{ displayName: "Typed Name", username: "", role: "user" },
		);
		let html = await response.text();

		expect(html).toContain('value="Typed Name"');
		expect(html).toMatch(/<option[^>]*value="user"[^>]*\sselected/);
	});

	test("POST says how to fix each refused field", async () => {
		let response = await post(
			routes.admin.subjectEdit.action.href({ subjectId: fixtures.subjectId }),
			{ displayName: "", username: "", role: "admin" },
		);
		let html = await response.text();

		expect(response.status).toBe(400);
		expect(html).toContain("Enter a display name.");
		expect(html).toContain("Use only letters, numbers and dashes");
		expect(html).not.toContain("Expected");
	});

	test("GET answers 404 for a subject that does not exist", async () => {
		let response = await get(
			routes.admin.subjectEdit.index.href({ subjectId: "00000000-0000-0000-0000-000000000000" }),
		);

		expect(response.status).toBe(404);
	});
});
