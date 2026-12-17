/**
 * An administrator opening an app as someone who allowed it, from the request to the end of
 * the visit: the tokens name both people, the person's own sessions stay as they were, and
 * every condition that should stop a visit does, at the moment it opens.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { unwrap } from "@sdxc/result";
import { http, HttpResponse } from "msw";
import { setupServer } from "msw/node";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, test, vi } from "vitest";

import type { TestApp } from "~/app/test/http";
import type { Fixtures } from "~/app/test/seed";

import { createTestApp } from "~/app/test/http";
import { postForm } from "~/app/test/passkeys";
import { authorizeUrl, exchangeCode, ORIGIN, seed, signIn } from "~/app/test/seed";
import { passSecondStep } from "~/app/test/two-step";
import routes from "~/routes/web";

const SUPPORT_URI = "https://client.example.com/auth/support";
const BACKCHANNEL = "https://client.example.com/backchannel";

/** Logout tokens the app received. */
let logoutTokens: string[] = [];

const SERVER = setupServer(
	http.post(BACKCHANNEL, async ({ request }) => {
		logoutTokens.push(new URLSearchParams(await request.text()).get("logout_token") ?? "");
		return new HttpResponse(null, { status: 200 });
	}),
);

let app: TestApp;
/** The seeded subject signs in, so it plays the administrator. */
let fixtures: Fixtures;
let adminId: string;
let personId: string;

/** The claims of a signed token, read without verifying it. */
function claimsOf(token: string): Record<string, unknown> {
	let payload = token.split(".")[1]!.replaceAll("-", "+").replaceAll("_", "/");
	return JSON.parse(atob(payload)) as Record<string, unknown>;
}

async function get(path: string): Promise<Response> {
	return await app.fetch(new Request(`${ORIGIN}${path}`, { redirect: "manual" }));
}

/** Gives the app two permissions of its own. */
async function listScopes(): Promise<void> {
	for (let [name, label] of [
		["monitors:read", "See your monitors"],
		["monitors:write", "Add and delete monitors"],
	] as const) {
		unwrap(
			await app.models.clientScopes.create({
				client_id: fixtures.clientId,
				name,
				label,
				description: null,
				makes_changes: name.endsWith("write") ? "true" : "false",
			}),
		);
	}
}

/** A request the person already allowed. */
async function allowedRequest(scope = "view"): Promise<string> {
	let { id } = await app.models.supportRequests.ask({
		subjectId: personId,
		adminId,
		clientId: fixtures.clientId,
		reason: "Your monitor shows as down",
		scope,
	});
	expect(await app.models.supportRequests.allow(id, personId)).toBe(true);
	return id;
}

/** Sends the authorization request the app makes once it was opened for a visit. */
async function openVisit(requestId: string, extra: Record<string, string> = {}): Promise<URL> {
	let url = authorizeUrl(fixtures, {
		scope: "openid email profile offline_access",
		login_hint: `support:${requestId}`,
		...extra,
	});
	let response = await app.fetch(new Request(url, { redirect: "manual" }));
	return new URL(response.headers.get("location")!);
}

/** Opens a visit and redeems its code. */
async function visit(requestId: string) {
	let code = (await openVisit(requestId)).searchParams.get("code")!;
	let response = await exchangeCode(app, fixtures, { code });
	return (await response.json()) as Record<string, string>;
}

/** Moves every proof of the second step this long into the past. */
async function ageProof(ms: number): Promise<void> {
	await app.models.sessions.query().update({ second_factor_at: Date.now() - ms });
}

beforeAll(() => SERVER.listen({ onUnhandledRequest: "bypass" }));
afterAll(() => SERVER.close());
afterEach(() => vi.useRealTimers());

beforeEach(async () => {
	logoutTokens = [];
	app = await createTestApp();
	fixtures = await seed(app);
	adminId = fixtures.subjectId;

	unwrap(await app.models.subjects.update(adminId, { role: "admin" }));
	unwrap(
		await app.models.clients.update(fixtures.clientId, {
			support_uri: SUPPORT_URI,
			backchannel_logout_uri: BACKCHANNEL,
		}),
	);

	let person = unwrap(
		await app.models.subjects.create({
			email_address: "grace@example.com",
			display_name: "Grace Hopper",
			username: "grace",
			avatar: "",
			email_verified_at: Date.now(),
		}),
	);
	personId = person.id;
	unwrap(await app.models.grants.findOrCreate(personId, fixtures.clientId));

	await signIn(app, fixtures);
	await passSecondStep(app, adminId);
});

describe("asking", () => {
	let page = () => routes.admin.subjectSupport.index.href({ subjectId: personId });

	test("mails the person where to answer, with the reason", async () => {
		let response = await postForm(app, page(), {
			clientId: fixtures.clientId,
			reason: "  Your monitor shows as down ",
			scope: `${fixtures.clientId} view`,
		});
		expect(response.status).toBe(303);

		let [request] = await app.models.supportRequests.findBySubjectId(personId);
		expect(request).toMatchObject({
			admin_id: adminId,
			reason: "Your monitor shows as down",
			scope: "view",
			allowed_at: null,
		});
		let sent = app.queued.at(-1);
		expect(sent).toMatchObject({ email: "supportRequested" });
		expect(JSON.stringify(sent)).toContain("/account/support");
		expect(await (await get(page())).text()).toContain("Your monitor shows as down");
	});

	test("needs a reason, and refuses a second request for the same app", async () => {
		let blank = await postForm(app, page(), { clientId: fixtures.clientId, reason: "  " });
		expect(blank.status).toBe(400);
		expect(await blank.text()).toContain("Write a reason");

		await allowedRequest();
		let again = await postForm(app, page(), { clientId: fixtures.clientId, reason: "More" });
		expect(again.status).toBe(400);
		expect(await again.text()).toContain("already have a request for this app");
		expect(await app.models.supportRequests.findBySubjectId(personId)).toHaveLength(1);
	});

	test("asks for the app's own permissions, and the person reads them", async () => {
		await listScopes();
		expect(await (await get(page())).text()).toContain("Add and delete monitors");

		let ask = (scope: string) =>
			postForm(app, page(), { clientId: fixtures.clientId, reason: "Why", scope });
		for (let scope of ["", "view", `${fixtures.clientId} change`, "another-app monitors:read"]) {
			let refused = await ask(scope);
			expect(refused.status).toBe(400);
			expect(await refused.text()).toContain("Choose at least one permission");
		}

		await ask(`${fixtures.clientId} monitors:write`);
		let [request] = await app.models.supportRequests.findBySubjectId(personId);
		expect(request).toMatchObject({ scope: "monitors:write" });
		expect(JSON.stringify(app.queued.at(-1))).toContain("Add and delete monitors");
	});

	test("offers no app that did not register where visits start", async () => {
		unwrap(await app.models.clients.update(fixtures.clientId, { support_uri: null }));
		expect(await (await get(page())).text()).toContain("None of their apps support this");

		let response = await postForm(app, page(), { clientId: fixtures.clientId, reason: "Why" });
		expect(response.status).toBe(400);
	});

	test("never reaches another admin", async () => {
		unwrap(await app.models.subjects.update(personId, { role: "admin" }));
		expect(await (await get(page())).text()).toContain("Admins cannot be opened");

		let response = await postForm(app, page(), { clientId: fixtures.clientId, reason: "Why" });
		expect(response.status).toBe(400);
		expect(await app.models.supportRequests.findBySubjectId(personId)).toEqual([]);
	});
});

describe("answering", () => {
	/** A request about the signed-in subject, made by the other account. */
	async function askedOfMe(): Promise<string> {
		unwrap(await app.models.subjects.update(adminId, { role: "user" }));
		unwrap(await app.models.subjects.update(personId, { role: "admin" }));
		let { id } = await app.models.supportRequests.ask({
			subjectId: adminId,
			adminId: personId,
			clientId: fixtures.clientId,
			reason: "Your monitor shows as down",
			scope: "view change",
		});
		return id;
	}

	let page = routes.account.support.index.href();
	let find = async (id: string) => (await app.models.supportRequests.find(id))!;

	test("shows who asks and why, and allowing opens it for a day", async () => {
		let id = await askedOfMe();
		let html = await (await get(page)).text();
		expect(html).toContain("Grace Hopper wants to open Client App as you");
		expect(html).toContain("Your monitor shows as down");
		expect(html).toContain("See everything you can see in Client App");
		expect(html).toContain("Make changes");

		await postForm(app, page, { intent: "allow", requestId: id });
		let request = await find(id);
		expect(request.open_by! - request.allowed_at!).toBe(24 * 60 * 60 * 1000);
		expect(app.queued.at(-1)).toMatchObject({ email: "supportAnswered" });
	});

	test("is announced on their profile, their apps and the sidebar until answered", async () => {
		let id = await askedOfMe();

		for (let path of [routes.account.profile.href(), routes.account.grants.index.href()]) {
			let html = await (await get(path)).text();
			let notice = html.indexOf("as you</");
			expect(notice).toBeGreaterThan(0);
			expect(notice).toBeLessThan(html.indexOf('data-slot="settings-section"'));
			expect(html).toContain("Allow or decline it before");
			expect(html).toContain("1 request to answer");
		}
		expect(await (await get(routes.account.sessions.index.href())).text()).toContain(
			"1 request to answer",
		);

		let second = await askedOfMe();
		expect(await (await get(routes.account.profile.href())).text()).toContain(
			"Support has 2 requests for you to answer",
		);

		await app.models.supportRequests.decline(second, adminId);
		await app.models.supportRequests.allow(id, adminId);
		let html = await (await get(routes.account.grants.index.href())).text();
		expect(html).not.toContain("to answer");
		expect(html.indexOf("See requests")).toBeLessThan(html.indexOf('role="list"'));
	});

	test("declining is final", async () => {
		let id = await askedOfMe();
		await postForm(app, page, { intent: "decline", requestId: id });
		await postForm(app, page, { intent: "allow", requestId: id });

		let request = await find(id);
		expect(request.declined_at).not.toBeNull();
		expect(request.allowed_at).toBeNull();
	});

	test("a request past its three days can no longer be allowed", async () => {
		let id = await askedOfMe();
		await app.models.supportRequests.query().update({ answer_by: Date.now() - 1 });
		await postForm(app, page, { intent: "allow", requestId: id });
		expect((await find(id)).allowed_at).toBeNull();
	});

	test("nobody answers or ends a request about someone else", async () => {
		let { id } = await app.models.supportRequests.ask({
			subjectId: personId,
			adminId,
			clientId: fixtures.clientId,
			reason: "Why",
			scope: "view",
		});
		for (let intent of ["allow", "decline", "end"]) {
			await postForm(app, page, { intent, requestId: id });
		}
		expect(await find(id)).toMatchObject({ allowed_at: null, declined_at: null, ended_at: null });
	});
});

describe("opening", () => {
	test("sends the admin to the app with the request as its hint", async () => {
		let id = await allowedRequest();
		let response = await get(routes.admin.supportVisit.href({ requestId: id }));
		let target = new URL(response.headers.get("location")!);

		expect(`${target.origin}${target.pathname}`).toBe(SUPPORT_URI);
		expect(target.searchParams.get("login_hint")).toBe(`support:${id}`);
		expect(target.searchParams.get("iss")).toMatch(/^https:/);
	});

	test("asks for a new code when the last one is over ten minutes old", async () => {
		let id = await allowedRequest();
		await ageProof(11 * 60 * 1000);

		let page = await get(routes.admin.supportVisit.href({ requestId: id }));
		expect(page.headers.get("location")).toContain("max_age=540");
		expect((await openVisit(id)).searchParams.get("error")).toBe("access_denied");
	});

	test("gives tokens that name both people, end with the visit and cannot be renewed", async () => {
		let tokens = await visit(await allowedRequest());
		let idToken = claimsOf(tokens.id_token!);
		let session = (await app.models.sessions.find(idToken.sid as string))!;

		for (let claims of [idToken, claimsOf(tokens.access_token!)]) {
			expect(claims).toMatchObject({
				sub: personId,
				act: { sub: adminId, name: "Jane Doe" },
				support_scope: "view",
				sid: session.id,
			});
			expect(claims.exp).toBeLessThanOrEqual(Math.ceil(session.expires_at / 1000));
		}
		expect(idToken.email).toBe("grace@example.com");
		expect(tokens.refresh_token).toBeUndefined();
		expect(Number(tokens.expires_in)).toBeLessThanOrEqual(3600);
	});

	test("a permission the app stopped offering is gone, and the last one ends the visit", async () => {
		await listScopes();
		let id = await allowedRequest("monitors:read monitors:write");
		let tokens = await visit(id);
		expect(claimsOf(tokens.id_token!)).toMatchObject({
			support_scope: "monitors:read monitors:write",
		});

		await app.models.clientScopes.query().where({ name: "monitors:write" }).delete();
		let left = await visit(id);
		expect(claimsOf(left.id_token!)).toMatchObject({ support_scope: "monitors:read" });

		await app.models.clientScopes.query().update({ name: "reports:read" });
		expect((await openVisit(id)).searchParams.get("error")).toBe("access_denied");
	});

	test("tells the person and leaves the admin signed in as themselves", async () => {
		await visit(await allowedRequest("view change"));
		expect(app.queued.at(-1)).toMatchObject({ email: "supportStarted" });
		expect(JSON.stringify(app.queued.at(-1))).toContain("grace@example.com");

		expect(await (await get(routes.account.profile.href())).text()).toContain("jane@example.com");
		expect(await app.models.sessions.findDevices(personId)).toEqual([]);
	});

	test("a normal sign-in carries no actor", async () => {
		let { searchParams } = new URL(
			(await app.fetch(new Request(authorizeUrl(fixtures), { redirect: "manual" }))).headers.get(
				"location",
			)!,
		);
		let tokens = (await (
			await exchangeCode(app, fixtures, { code: searchParams.get("code")! })
		).json()) as Record<string, string>;
		expect(claimsOf(tokens.id_token!)).not.toHaveProperty("act");
		expect(claimsOf(tokens.id_token!)).not.toHaveProperty("sid");
	});

	test.each<[string, (id: string) => Promise<unknown>]>([
		["the request was ended", (id) => app.models.supportRequests.end(id)],
		[
			"its day has passed",
			() => app.models.supportRequests.query().update({ open_by: Date.now() - 1 }),
		],
		[
			"another admin made it",
			() => app.models.supportRequests.query().update({ admin_id: personId }),
		],
		[
			"the visitor is an admin no longer",
			() => app.models.subjects.update(adminId, { role: "user" }),
		],
		["the person became an admin", () => app.models.subjects.update(personId, { role: "admin" })],
		[
			"the app stopped taking visits",
			() => app.models.clients.update(fixtures.clientId, { support_uri: null }),
		],
		[
			"the person left the app",
			() => app.models.grants.deleteBySubjectAndClient(personId, fixtures.clientId),
		],
	])("is refused when %s", async (_, change) => {
		let id = await allowedRequest();
		await change(id);
		let target = await openVisit(id);
		expect(target.searchParams.get("error")).toBe("access_denied");
		expect(target.searchParams.get("code")).toBeNull();
		expect(await app.models.sessions.findBySupportRequest(id)).toEqual([]);
	});

	test("is refused before the person answered, and for an unknown request", async () => {
		let { id } = await app.models.supportRequests.ask({
			subjectId: personId,
			adminId,
			clientId: fixtures.clientId,
			reason: "Why",
			scope: "view",
		});
		expect((await openVisit(id)).searchParams.get("error")).toBe("access_denied");
		expect((await openVisit("nothing")).searchParams.get("error")).toBe("access_denied");
	});
});

describe("ending", () => {
	async function userinfo(token: string): Promise<Response> {
		return await app.fetch(
			new Request(`${ORIGIN}${routes.userinfo.href()}`, {
				headers: { authorization: `Bearer ${token}` },
			}),
		);
	}

	async function introspect(token: string): Promise<Record<string, unknown>> {
		let response = await app.fetch(
			new Request(`${ORIGIN}${routes.oauth.introspect.href()}`, {
				method: "POST",
				headers: {
					"content-type": "application/x-www-form-urlencoded",
					authorization: `Basic ${btoa(`${fixtures.clientId}:${fixtures.clientSecret}`)}`,
				},
				body: new URLSearchParams({ token }),
			}),
		);
		return (await response.json()) as Record<string, unknown>;
	}

	test("stops the tokens at once and tells the app which session ended", async () => {
		let id = await allowedRequest();
		let tokens = await visit(id);
		let { sid } = claimsOf(tokens.id_token!);
		let actor = { act: { sub: adminId, name: "Jane Doe" }, support_scope: "view" };

		expect(await (await userinfo(tokens.access_token!)).json()).toMatchObject(actor);
		expect(await introspect(tokens.access_token!)).toMatchObject({ active: true, ...actor });

		await postForm(app, routes.admin.subjectSupport.action.href({ subjectId: personId }), {
			intent: "end",
			requestId: id,
		});

		expect((await userinfo(tokens.access_token!)).status).toBe(401);
		expect(await introspect(tokens.access_token!)).toEqual({ active: false });
		expect(logoutTokens).toHaveLength(1);
		expect(claimsOf(logoutTokens[0]!)).toMatchObject({ sid, aud: fixtures.clientId });
		expect(claimsOf(logoutTokens[0]!)).not.toHaveProperty("sub");
	});

	test("ends with the administrator's role", async () => {
		let id = await allowedRequest();
		let tokens = await visit(id);
		unwrap(await app.models.subjects.update(adminId, { role: "user" }));
		expect((await userinfo(tokens.access_token!)).status).toBe(401);
	});

	test("signing out of the app ends the visit and nobody's own session", async () => {
		unwrap(
			await app.models.sessions.create({ subject_id: personId, client_id: fixtures.clientId }),
		);
		let id = await allowedRequest();
		let tokens = await visit(id);

		let response = await get(
			routes.oidc.logout.index.href(null, {
				searchParams: {
					id_token_hint: tokens.id_token!,
					post_logout_redirect_uri: "https://client.example.com/logout",
				},
			}),
		);

		expect(response.headers.get("location")).toBe("https://client.example.com/logout");
		expect(await app.models.sessions.findBySupportRequest(id)).toEqual([]);
		expect(await app.models.sessions.findDevices(personId)).toHaveLength(1);
		expect((await get(routes.account.profile.href())).status).toBe(200);
	});
});
