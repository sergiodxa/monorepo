/**
 * A support visit from start to end through the real router and session: the provider's link, the
 * sign-in it opens, the pages it shows, and each way it ends. The provider is answered by MSW
 * with tokens it really signed.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { MemoryBilling } from "@sdxc/billing/providers/memory";
import { createEnv, createKVNamespace } from "@sdxc/cloudflare-mocks";
import { isFailure } from "@sdxc/result";
import { generateUUID } from "@sdxc/uuid/v4";
import { http, HttpResponse } from "msw";
import { setupServer } from "msw/node";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, test, vi } from "vitest";

import { createTestDatabase } from "~/app/test/db";
import {
	createTestProvider,
	epoch,
	PROVIDER_ISSUER,
	PROVIDER_ORIGIN,
	TEST_CLIENT_ID,
} from "~/app/test/provider";
import { memberships, supportVisits, teams, userPreferences } from "~/database/schema";
import routes from "~/routes/web";

let kv = createKVNamespace();
let { db } = createTestDatabase();
let platform = new MemoryBilling();

vi.doMock("cloudflare:workers", async (importOriginal) => ({
	...(await importOriginal<typeof import("cloudflare:workers")>()),
	env: createEnv<Env>(
		{ CLIENT_ID: TEST_CLIENT_ID, CLIENT_SECRET: "client-secret", KV: kv },
		{ strict: false },
	),
	waitUntil: (promise: Promise<unknown>) => promise,
}));
vi.doMock("cloudflare:sockets", () => ({ connect: () => undefined }));
vi.doMock("~/app/initializers/database", () => ({ openDatabase: () => db }));
vi.doMock("~/app/initializers/billing", () => ({ polar: platform }));

let { createWebRouter } = await import("~/app/initializers/router");
let router = createWebRouter({ kv, cookieSecret: "test", secure: false });

/** The person being visited, and the member of the support staff visiting them. */
const PERSON = "person-1";
const ACTOR = { sub: "staff-1", name: "Grace" };

/** The end of a visit as the provider announces it to an app. */
const LOGOUT_EVENT = { "http://schemas.openid.net/event/backchannel-logout": {} };

let provider = await createTestProvider();
let nonce = "";
let visitClaims: Record<string, unknown> = {};

let server = setupServer(
	...provider.handlers,
	http.post(`${PROVIDER_ORIGIN}/oauth/token`, async () =>
		HttpResponse.json({
			access_token: await provider.sign({
				iss: PROVIDER_ISSUER,
				aud: TEST_CLIENT_ID,
				sub: PERSON,
				exp: epoch(3600),
			}),
			id_token: await provider.sign({
				iss: PROVIDER_ISSUER,
				aud: TEST_CLIENT_ID,
				sub: PERSON,
				name: "Ada",
				email: "ada@example.com",
				exp: epoch(3600),
				nonce,
				...visitClaims,
			}),
			token_type: "Bearer",
			expires_in: 3600,
		}),
	),
);

beforeAll(() => server.listen({ onUnhandledRequest: "error" }));
beforeEach(() => {
	visitClaims = {
		act: ACTOR,
		sid: `visit-${generateUUID()}`,
		support_scope: "monitors:read status-pages:write",
	};
});
afterEach(() => {
	vi.useRealTimers();
	server.resetHandlers();
});
afterAll(() => server.close());

let team = await db.create(
	teams,
	{ id: generateUUID(), owner_id: PERSON, name: "Acme", slug: "acme", logo: null },
	{ touch: true, returnRow: true },
);
await db.create(
	memberships,
	{ id: generateUUID(), subject_id: PERSON, team_id: team.id, role: "admin" },
	{ touch: true },
);
await db.create(
	userPreferences,
	{ id: generateUUID(), subject_id: PERSON, preferred_language: "ja" },
	{ touch: true },
);

/** One browser: it keeps the cookies every answer sets. */
class Browser {
	#cookies = new Map<string, string>();

	async fetch(path: string, init: RequestInit = {}): Promise<Response> {
		let url = new URL(path, "https://uptime.test");
		let headers = new Headers(init.headers);
		headers.set("Origin", url.origin);
		headers.set("Accept-Language", "en");
		headers.set("Cookie", [...this.#cookies].map(([name, value]) => `${name}=${value}`).join("; "));
		let response = await router.fetch(new Request(url, { ...init, headers, redirect: "manual" }));
		for (let cookie of response.headers.getSetCookie()) {
			let [pair = ""] = cookie.split(";");
			let at = pair.indexOf("=");
			this.#cookies.set(pair.slice(0, at), pair.slice(at + 1));
		}
		return response;
	}
}

/** The link the provider sends a visitor to. */
function startLink(query: Record<string, string> = {}): string {
	let params = new URLSearchParams({
		iss: PROVIDER_ORIGIN,
		login_hint: "support:request-1",
		...query,
	});
	return `${routes.supportVisit.href()}?${params}`;
}

/** Follows a visit's link through the provider's answer, ending on what the app says next. */
async function visit(browser: Browser): Promise<Response> {
	let started = await browser.fetch(startLink());
	let authorize = new URL(started.headers.get("Location") ?? "");
	nonce = authorize.searchParams.get("nonce") ?? "";
	let state = authorize.searchParams.get("state") ?? "";
	let callback = new URLSearchParams({ code: "code-1", state, iss: PROVIDER_ISSUER });
	return browser.fetch(`${routes.auth.index.href()}?${callback}`);
}

/** Posts a logout notice as the provider's server does, with no cookie. */
async function notify(claims: Record<string, unknown>, signer = provider): Promise<Response> {
	let token = await signer.sign({
		iss: PROVIDER_ISSUER,
		aud: TEST_CLIENT_ID,
		exp: epoch(120),
		jti: generateUUID(),
		events: LOGOUT_EVENT,
		...claims,
	});
	return router.fetch(
		new Request(`https://uptime.test${routes.webhooks.auth.logout.href()}`, {
			method: "POST",
			headers: { "Content-Type": "application/x-www-form-urlencoded" },
			body: new URLSearchParams({ logout_token: token }).toString(),
		}),
	);
}

const DASHBOARD = routes.app.team.statusPages.index.href({ team: "acme" });

describe("starting a visit", () => {
	test("opens the app's sign-in with the visit named", async () => {
		let started = await new Browser().fetch(startLink());
		let authorize = new URL(started.headers.get("Location") ?? "");

		expect(authorize.origin).toBe(PROVIDER_ORIGIN);
		expect(authorize.searchParams.get("login_hint")).toBe("support:request-1");
		expect(authorize.searchParams.get("client_id")).toBe(TEST_CLIENT_ID);
	});

	test.each([
		["another provider's address", { iss: "https://evil.example" }],
		["a hint that names no visit", { login_hint: "ada@example.com" }],
	])("goes home for %s", async (_, query) => {
		let response = await new Browser().fetch(startLink(query));
		expect(response.headers.get("Location")).toBe(routes.home.href());
	});

	test("signs the visitor in as the person and says so, changing nothing of theirs", async () => {
		let browser = new Browser();
		let landed = await visit(browser);
		expect(landed.headers.get("Location")).toBe(routes.app.index.href());
		expect(landed.headers.getSetCookie().join()).not.toContain("language");

		let page = await browser.fetch(DASHBOARD);
		expect(page.status).toBe(200);
		let body = await page.text();
		expect(body).toContain("Grace from support is using Uptime as ada@example.com.");
		expect(body).not.toContain("/portal?");

		expect(isFailure(await platform.customers.find({ externalId: PERSON }))).toBe(true);
		let refused = await browser.fetch(routes.app.team.account.href({ team: "acme" }));
		expect(refused.status).toBe(403);
	});

	test.each([
		["who is acting", { act: { sub: "staff-1" } }],
		["the visit's own id", { sid: undefined }],
		["what was allowed", { support_scope: undefined }],
		["anything this app offers", { support_scope: "team:read" }],
	])("signs nobody in when the token leaves out %s", async (_, claims) => {
		visitClaims = { ...visitClaims, ...claims };
		let browser = new Browser();

		expect((await visit(browser)).status).toBe(400);
		expect((await browser.fetch(DASHBOARD)).status).toBe(303);
	});
});

describe("ending a visit", () => {
	test("signs the visitor out when the provider says it ended", async () => {
		let browser = new Browser();
		await visit(browser);

		expect((await notify({ sid: visitClaims.sid })).status).toBe(200);

		expect((await browser.fetch(DASHBOARD)).status).toBe(303);
	});

	test("signs the visitor out when its time is up, with no notice", async () => {
		let browser = new Browser();
		await visit(browser);

		vi.useFakeTimers({ toFake: ["Date"], now: Date.now() + 61 * 60 * 1000 });

		expect((await browser.fetch(DASHBOARD)).status).toBe(303);
	});

	test("signs the visitor out when they end it", async () => {
		let browser = new Browser();
		await visit(browser);

		let ended = await browser.fetch(routes.logout.action.href(), { method: "POST" });

		expect(ended.headers.get("Location")).toContain(`${PROVIDER_ORIGIN}/oidc/logout`);
		expect(await db.find(supportVisits, String(visitClaims.sid))).toBeNull();
		expect((await browser.fetch(DASHBOARD)).status).toBe(303);
	});

	test.each([
		["for another app", { aud: "client-2" }],
		["from another issuer", { iss: "https://evil.example" }],
		["that expired", { exp: epoch(-600) }],
		["that is an ID token", { events: undefined, nonce: "n" }],
		["carrying a nonce", { nonce: "n" }],
	])("ignores a notice %s", async (_, claims) => {
		let browser = new Browser();
		await visit(browser);

		expect((await notify({ sid: visitClaims.sid, ...claims })).status).toBe(400);

		expect((await browser.fetch(DASHBOARD)).status).toBe(200);
	});

	test("ignores a notice another key signed", async () => {
		let browser = new Browser();
		await visit(browser);

		expect((await notify({ sid: visitClaims.sid }, await createTestProvider())).status).toBe(400);

		expect((await browser.fetch(DASHBOARD)).status).toBe(200);
	});

	test("accepts a notice about a session it holds nothing for", async () => {
		expect((await notify({ sid: "someone-else", sub: PERSON })).status).toBe(200);
	});
});
