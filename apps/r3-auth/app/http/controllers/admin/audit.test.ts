/**
 * Router-level tests of the audit log: what a request records, who the three admin pages show it
 * to, how they filter it, and what is left of it once an account or an app is deleted.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { unwrap } from "@sdxc/result";
import { beforeEach, expect, test, vi } from "vitest";

import type { AuditEvent } from "~/app/models/audit-events";
import type { TestApp } from "~/app/test/http";
import type { Fixtures } from "~/app/test/seed";

import { auditDetails } from "~/app/models/audit-events";
import { accountNumber } from "~/app/services/account-number";
import { createTestApp } from "~/app/test/http";
import { postForm } from "~/app/test/passkeys";
import { authorizeUrl, EMAIL, ORIGIN, PASSWORD, seed, signIn } from "~/app/test/seed";
import { passSecondStep } from "~/app/test/two-step";
import routes from "~/routes/web";

let app: TestApp;
let fixtures: Fixtures;

/** Another person, with an entry of their own. */
let ada: string;

beforeEach(async () => {
	app = await createTestApp();
	fixtures = await seed(app);
	unwrap(await app.models.subjects.update(fixtures.subjectId, { role: "admin" }));
	ada = unwrap(
		await app.models.subjects.create({
			email_address: "ada@example.com",
			display_name: "Ada Lovelace",
			username: "ada",
			avatar: "https://example.com/ada.png",
		}),
	).id;
});

/** Signs in as an admin who proved the second step. */
async function signInAsAdmin(): Promise<void> {
	await signIn(app, fixtures);
	await passSecondStep(app, fixtures.subjectId);
}

/** The entry of an action, once it is saved in the background. */
async function recorded(action: string): Promise<AuditEvent> {
	return await vi.waitFor(async () => {
		let event = await app.models.auditEvents.findBy({ action });
		if (!event) throw new Error(`${action} was not recorded`);
		return event;
	});
}

/** Records something Ada did in the seeded app, without a request. */
async function adaOpened(clientId = fixtures.clientId): Promise<void> {
	await app.models.auditEvents.record({
		action: "app.opened",
		actorType: "person",
		actorId: ada,
		subjectId: ada,
		clientId,
		ip: "203.0.113.7",
		userAgent: "Ada's browser",
		at: Date.now(),
	});
}

/** Registers another app. */
async function createReader() {
	return unwrap(
		await app.models.clients.create({
			name: "Reader",
			redirect_uri: "https://reader.example.com/callback",
			logout_uri: "https://reader.example.com",
		}),
	);
}

/** The text of a page, without its markup. */
async function read(path: string): Promise<string> {
	let response = await app.fetch(new Request(`${ORIGIN}${path}`, { redirect: "manual" }));
	expect(response.status).toBe(200);
	let html = await response.text();
	let list = /<main[\s\S]*<\/main>/.exec(html)?.[0] ?? html;
	return list
		.replaceAll(/<!--[\s\S]*?-->/g, "")
		.replaceAll(/<[^>]+>/g, "")
		.replaceAll(/\s+/g, " ");
}

/** Posts an address and password to the sign-in page opened for the seeded app. */
async function tryPassword(email: string, password: string): Promise<void> {
	await app.fetch(new Request(authorizeUrl(fixtures)));
	await app.fetch(
		new Request(`${ORIGIN}${routes.passwordSignIn.action.href()}`, {
			method: "POST",
			redirect: "manual",
			headers: { "user-agent": "Test browser", "cf-connecting-ip": "198.51.100.4" },
			body: new URLSearchParams({ email, password }),
		}),
	);
}

test("a sign-in says who, where, from where and in which trace", async () => {
	await tryPassword(EMAIL, PASSWORD);

	let event = await recorded("sign_in.completed");
	expect(event).toMatchObject({
		outcome: "done",
		actor_type: "person",
		actor_id: fixtures.subjectId,
		subject_id: fixtures.subjectId,
		client_id: fixtures.clientId,
		ip_address: "198.51.100.4",
		user_agent: "Test browser",
	});
	expect(event.trace_id).toMatch(/^[\da-f]{32}$/);
	expect(auditDetails(event)).toEqual({ method: "pwd" });
});

test("a wrong password names the account it was for, and nobody as who typed it", async () => {
	await tryPassword(EMAIL.toUpperCase(), "not-the-password");

	expect(await recorded("sign_in.refused")).toMatchObject({
		outcome: "refused",
		actor_id: null,
		subject_id: fixtures.subjectId,
	});
});

test("an address without an account is not kept", async () => {
	await tryPassword("nobody@example.com", "not-the-password");

	let event = await recorded("sign_in.refused");
	expect(event.subject_id).toBeNull();
	expect(JSON.stringify(event)).not.toContain("nobody@example.com");
});

test("an entry that cannot be saved stops nobody", async () => {
	await signInAsAdmin();
	await app.db.exec('drop table "audit_events"');

	let edited = await postForm(app, routes.admin.subjectEdit.action.href({ subjectId: ada }), {
		displayName: "Ada Byron",
		username: "ada",
		role: "user",
	});

	expect(edited.status).toBe(303);
	expect((await app.models.subjects.find(ada))?.display_name).toBe("Ada Byron");
});

test("an edit names the fields it changed and none of their values", async () => {
	await signInAsAdmin();
	await postForm(app, routes.admin.subjectEdit.action.href({ subjectId: ada }), {
		displayName: "Ada Byron",
		username: "ada",
		role: "user",
	});

	let event = await recorded("profile.updated");
	expect(event).toMatchObject({ actor_type: "admin", actor_id: fixtures.subjectId });
	expect(event.subject_id).toBe(ada);
	expect(auditDetails(event)).toEqual({ fields: ["display_name"] });
	expect(await read(routes.admin.audit.href())).toContain("Changed: name");
});

test("the page is only for admins", async () => {
	unwrap(await app.models.subjects.update(fixtures.subjectId, { role: "user" }));
	await signIn(app, fixtures);

	for (let path of [
		routes.admin.audit.href(),
		routes.admin.auditVisit.href({ visitId: "a visit" }),
		routes.admin.subjectAudit.href({ subjectId: ada }),
		routes.admin.clientAudit.href({ clientId: fixtures.clientId }),
	]) {
		let response = await app.fetch(new Request(`${ORIGIN}${path}`, { redirect: "manual" }));
		expect(response.status).not.toBe(200);
	}
});

test("the whole log is searched by person and filtered by app", async () => {
	await signInAsAdmin();
	await adaOpened();
	let page = routes.admin.audit.href();
	let client = await createReader();

	expect(await read(page)).toContain("Ada Lovelace opened");
	for (let search of ["lovelace", "@ada", "ada@example.com", accountNumber(ada), ada]) {
		let found = await read(`${page}?q=${encodeURIComponent(search)}`);
		expect([search, found.includes("Ada Lovelace opened")]).toEqual([search, true]);
		expect(found).toContain("1 entry");
	}
	expect(await read(`${page}?q=grace`)).toContain("Nothing matches these filters");
	expect(await read(`${page}?app=${client.id}`)).toContain("Nothing matches these filters");
	expect(await read(`${page}?app=${client.id}&app=${fixtures.clientId}`)).toContain(
		"Ada Lovelace opened",
	);
});

test("a person's log has what they did and what was done to them, and nobody else's", async () => {
	await signInAsAdmin();
	await adaOpened();
	await app.models.auditEvents.record({
		action: "role.changed",
		actorType: "command",
		subjectId: ada,
		details: { role: "admin" },
		at: Date.now(),
	});

	let text = await read(routes.admin.subjectAudit.href({ subjectId: ada }));
	expect(text).toContain("Ada Lovelace opened");
	expect(text).toContain("A command made Ada Lovelace an admin");
	expect(text).toContain("2 entries");
	expect(await read(routes.admin.subject.index.href({ subjectId: ada }))).toContain("Audit log");
});

test("an app's log has only that app", async () => {
	await signInAsAdmin();
	await adaOpened();
	await adaOpened("another-app");

	let text = await read(routes.admin.clientAudit.href({ clientId: fixtures.clientId }));
	expect(text).toContain(`Ada Lovelace opened`);
	expect(text).not.toContain("[deleted]");
	expect(text).toContain("2 entries");
});

test("a deleted account shows as deleted and forgets where it signed in", async () => {
	await signInAsAdmin();
	await adaOpened();
	await postForm(app, routes.admin.subject.action.href({ subjectId: ada }), { intent: "delete" });
	let deletion = await recorded("account.deleted");

	let mention = "[deleted]";
	let all = await read(routes.admin.audit.href());
	expect(all).toContain(`${mention} opened`);
	expect(all).toContain(`deleted the account of ${mention}`);
	expect(all).not.toContain("Ada");

	let own = await read(`${routes.admin.audit.href()}?q=${accountNumber(ada)}`);
	expect(own).toContain("2 entries");
	expect(await read(routes.admin.subjectAudit.href({ subjectId: ada }))).toContain("2 entries");

	let opened = await app.models.auditEvents.findBy({ action: "app.opened", actor_id: ada });
	expect(opened).toMatchObject({ ip_address: null, user_agent: null });
	expect(deletion.actor_id).toBe(fixtures.subjectId);
});

test("a deleted app keeps its name", async () => {
	await signInAsAdmin();
	let { id: clientId } = await createReader();
	await adaOpened(clientId);
	await postForm(app, routes.admin.client.action.href({ clientId }), { intent: "delete" });
	await recorded("client.deleted");

	let mention = "Reader [deleted]";
	expect(await read(routes.admin.audit.href())).toContain(`deleted the app ${mention}`);
	expect(await read(routes.admin.clientAudit.href({ clientId }))).toContain(`opened ${mention}`);
});

test("an account, app or visit nothing names is not found", async () => {
	await signInAsAdmin();
	for (let path of [
		routes.admin.subjectAudit.href({ subjectId: "nobody" }),
		routes.admin.clientAudit.href({ clientId: "nothing" }),
		routes.admin.auditVisit.href({ visitId: "no visit" }),
	]) {
		expect((await app.fetch(new Request(`${ORIGIN}${path}`))).status).toBe(404);
	}
});

/** Records several things a person did in one visit, a refused attempt first. */
async function adaVisited(names = 2): Promise<void> {
	let from = { visitId: "ada's visit", ip: "203.0.113.7", clientId: fixtures.clientId };
	await app.models.auditEvents.record({
		...from,
		action: "sign_in.refused",
		outcome: "refused",
		actorType: "person",
		subjectId: ada,
		details: { method: "pwd" },
		at: Date.UTC(2026, 11, 21, 14, 11),
	});
	let own = { ...from, actorType: "person", actorId: ada, subjectId: ada } as const;
	await app.models.auditEvents.record({
		...own,
		action: "sign_in.completed",
		details: { method: "pwd" },
		at: Date.UTC(2026, 11, 21, 14, 12),
	});
	for (let index = 0; index < names; index++) {
		await app.models.auditEvents.record({
			...own,
			clientId: null,
			action: "profile.updated",
			details: { fields: ["display_name"] },
			at: Date.UTC(2026, 11, 21, 14, 24),
		});
	}
}

test("a visit is one line with everything done in it, said without the name", async () => {
	await signInAsAdmin();
	await adaVisited();

	let text = await read(routes.admin.audit.href());
	expect(text).toMatch(/Ada Lovelace signed in to .+ and did 3 more things/);
	expect(text).toMatch(/Dec 21, 2:11 – 2:24 PM · 203\.0\.113\.7/);
	expect(text).toContain("1 refused");
	expect(text).toContain("with a wrong password");
	expect(text).not.toContain("as Ada Lovelace");
	expect(text).not.toContain("Ada Lovelace edited");
	expect(text).toContain("edited their profile");
	expect(text).not.toContain("Matches");
});

test("a page about an app shows the whole visit and marks what is about the app", async () => {
	await signInAsAdmin();
	await adaVisited();

	let text = await read(routes.admin.clientAudit.href({ clientId: fixtures.clientId }));
	expect(text).toContain("edited their profile");
	expect(text.split("Matches")).toHaveLength(3);
});

test("a long visit loads only its last entries and leads to all of them", async () => {
	await signInAsAdmin();
	await adaVisited(98);

	let page = routes.admin.audit.href();
	let text = await read(page);
	expect(text).toMatch(/Ada Lovelace signed in to .+ and did 99 more things/);
	expect(text).toContain("1 refused");
	expect(text).toContain("See all 100");
	expect(text.split("edited their profile")).toHaveLength(6);

	let filtered = await read(routes.admin.clientAudit.href({ clientId: fixtures.clientId }));
	expect(filtered.split("Matches")).toHaveLength(3);
	expect(filtered.split("edited their profile")).toHaveLength(4);

	let visit = routes.admin.auditVisit.href({ visitId: "ada's visit" });
	let html = await (await app.fetch(new Request(`${ORIGIN}${visit}`))).text();
	expect(html.match(/edited their profile/g)).toHaveLength(48);
	let after = /[?&]after=([\w-]+)/.exec(html)?.[1];
	let part = await (
		await app.fetch(new Request(`${ORIGIN}${visit}?after=${after}&frame=1`))
	).text();
	expect(part).not.toContain("<html");
	expect(part.match(/<li/g)).toHaveLength(50);
	expect(part).not.toContain("Show later entries");
});

test("a short visit has nothing more to see", async () => {
	await signInAsAdmin();
	await adaVisited(8);

	expect(await read(routes.admin.audit.href())).not.toContain("See all");
});

test("what one browser does is one visit, until somebody signs out", async () => {
	await app.fetch(new Request(authorizeUrl(fixtures), { headers: { Accept: "text/html" } }));
	await tryPassword(EMAIL, "not-the-password");
	await tryPassword(EMAIL, PASSWORD);

	let refused = await recorded("sign_in.refused");
	let completed = await recorded("sign_in.completed");
	expect(completed.visit_id).toMatch(/^[\da-f-]{36}$/);
	expect(refused.visit_id).toBe(completed.visit_id);

	await postForm(app, routes.oidc.logout.action.href(), {});
	expect((await recorded("sign_out.completed")).visit_id).toBe(completed.visit_id);

	await app.fetch(new Request(authorizeUrl(fixtures), { headers: { Accept: "text/html" } }));
	await tryPassword(EMAIL, PASSWORD);
	await vi.waitFor(async () => {
		let entries = await app.models.auditEvents.query().where({ action: "sign_in.completed" }).all();
		expect(new Set(entries.map((entry) => entry.visit_id)).size).toBe(2);
	});
});

test("the list goes on with only its next part, and says where it ends", async () => {
	await signInAsAdmin();
	for (let index = 0; index < 60; index++) await adaOpened();
	let page = `${routes.admin.audit.href()}?q=lovelace`;

	let html = await (await app.fetch(new Request(`${ORIGIN}${page}`))).text();
	expect(html.match(/role="listitem"/g)).toHaveLength(50);
	let before = /[?&]before=([\w-]+)/.exec(html)?.[1];

	let part = await (
		await app.fetch(new Request(`${ORIGIN}${page}&before=${before}&frame=1`))
	).text();
	expect(part).not.toContain("<html");
	expect(part.match(/role="listitem"/g)).toHaveLength(10);
	expect(part).toContain("That is everything from the last 90 days.");

	let older = await read(`${page}&before=${before}`);
	expect(older).toContain("Show the newest entries");
	expect(older).toContain("60 entries");
});
